const { Op } = require('sequelize');

/**
 * Safely merges a soft-delete predicate into an existing Sequelize `where` clause
 * without clobbering existing Symbol operators (such as Op.or / Op.and).
 */
function mergeWhere(existingWhere, condition) {
  if (!existingWhere) {
    return { ...condition };
  }
  return {
    [Op.and]: [existingWhere, condition],
  };
}

/**
 * Recursively applies the default `deletedAt: null` filter to included
 * associations that also define a `deletedAt` attribute.
 */
function applyFilterToIncludes(includes, includeDeleted) {
  if (!includes || includeDeleted) {
    return;
  }

  const list = Array.isArray(includes) ? includes : [includes];
  for (const inc of list) {
    if (!inc || typeof inc !== 'object') {
      continue;
    }

    const targetModel = inc.model;
    const hasSoftDelete = Boolean(targetModel?.rawAttributes?.deletedAt);

    if (hasSoftDelete && !inc.includeDeleted) {
      const filter = inc.onlyDeleted
        ? { deletedAt: { [Op.ne]: null } }
        : { deletedAt: null };
      inc.where = mergeWhere(inc.where, filter);
      if (inc.required === undefined) {
        inc.required = false;
      }
    }

    if (inc.include) {
      applyFilterToIncludes(inc.include, Boolean(inc.includeDeleted));
    }
  }
}

/**
 * Attaches soft-delete behavior to a Sequelize model using ORM hooks.
 *
 * Features:
 * - Tracks `createdAt`, `updatedAt` (via Sequelize `timestamps: true`) and `deletedAt`.
 * - Excludes soft-deleted records by default on `findAll`, `findOne`, `findByPk`,
 *   `findAndCountAll`, `count`, and `update` via `beforeFind`, `beforeCount`,
 *   and `beforeBulkUpdate` hooks.
 * - Converts `instance.destroy()` and `Model.destroy()` into soft deletes (setting
 *   `deletedAt` and updating `updatedAt`) unless `{ force: true }` is passed.
 * - Supports opt-in visibility via `{ includeDeleted: true }` or `{ onlyDeleted: true }`.
 * - Provides `instance.restore()` and `Model.restore()` with `beforeRestore`/`afterRestore` hooks.
 */
function attachSoftDelete(Model) {
  if (!Model.rawAttributes.deletedAt) {
    throw new Error(
      `Model "${Model.name}" must define a "deletedAt" column to use attachSoftDelete.`
    );
  }

  // 1. Exclude soft-deleted records by default on all read queries
  Model.addHook('beforeFind', 'softDeleteBeforeFind', (options = {}) => {
    if (options.onlyDeleted) {
      options.where = mergeWhere(options.where, {
        deletedAt: { [Op.ne]: null },
      });
    } else if (!options.includeDeleted) {
      options.where = mergeWhere(options.where, { deletedAt: null });
    }

    if (options.include) {
      applyFilterToIncludes(options.include, Boolean(options.includeDeleted));
    }
  });

  // 2. Exclude soft-deleted records by default on count queries
  Model.addHook('beforeCount', 'softDeleteBeforeCount', (options = {}) => {
    if (options.onlyDeleted) {
      options.where = mergeWhere(options.where, {
        deletedAt: { [Op.ne]: null },
      });
    } else if (!options.includeDeleted) {
      options.where = mergeWhere(options.where, { deletedAt: null });
    }
  });

  // 3. Guard against updating an already soft-deleted instance unless restoring
  Model.addHook('beforeUpdate', 'softDeleteBeforeUpdate', (instance, options = {}) => {
    const isDeleted = instance.previous('deletedAt') !== null && instance.previous('deletedAt') !== undefined;
    if (isDeleted && !options.allowRestore && !options.includeDeleted) {
      throw new Error(
        `Cannot update soft-deleted ${Model.name} record (id=${instance.get('id')}). Restore it first.`
      );
    }
  });

  // 4. Exclude soft-deleted records from bulk updates by default
  Model.addHook('beforeBulkUpdate', 'softDeleteBeforeBulkUpdate', (options = {}) => {
    if (!options.includeDeleted && !options.allowRestore) {
      options.where = mergeWhere(options.where, { deletedAt: null });
    }
  });

  // 5. Intercept instance.destroy() to perform soft delete via hooks unless force: true
  const originalInstanceDestroy = Model.prototype.destroy;
  Model.prototype.destroy = async function softDeleteInstance(options = {}) {
    if (options.force) {
      return originalInstanceDestroy.call(this, options);
    }

    if (this.get('deletedAt') !== null && this.get('deletedAt') !== undefined) {
      return this;
    }

    await Model.runHooks('beforeDestroy', this, options);

    const now = new Date();
    this.setDataValue('deletedAt', now);
    this.changed('deletedAt', true);

    await this.save({
      ...options,
      allowRestore: true,
      validate: false,
      fields: ['deletedAt', 'updatedAt'],
    });

    await Model.runHooks('afterDestroy', this, options);
    return this;
  };

  // 6. Intercept Model.destroy() to perform bulk soft delete unless force: true
  const originalStaticDestroy = Model.destroy;
  Model.destroy = async function softDeleteBulk(options = {}) {
    if (options.force) {
      return originalStaticDestroy.call(Model, options);
    }

    await Model.runHooks('beforeBulkDestroy', options);

    const now = new Date();
    const where = mergeWhere(options.where, { deletedAt: null });
    const [affectedRows] = await Model.update(
      { deletedAt: now },
      {
        ...options,
        where,
        allowRestore: true,
        includeDeleted: true,
      }
    );

    await Model.runHooks('afterBulkDestroy', options);
    return affectedRows;
  };

  // 7. Restore a soft-deleted instance (clears deletedAt and bumps updatedAt)
  Model.prototype.restore = async function restoreInstance(options = {}) {
    if (this.get('deletedAt') === null || this.get('deletedAt') === undefined) {
      return this;
    }

    await Model.runHooks('beforeRestore', this, options);

    this.setDataValue('deletedAt', null);
    this.changed('deletedAt', true);

    await this.save({
      ...options,
      allowRestore: true,
      validate: false,
      fields: ['deletedAt', 'updatedAt'],
    });

    await Model.runHooks('afterRestore', this, options);
    return this;
  };

  // 8. Bulk restore matching soft-deleted records
  Model.restore = async function restoreBulk(options = {}) {
    await Model.runHooks('beforeBulkRestore', options);

    const where = mergeWhere(options.where, {
      deletedAt: { [Op.ne]: null },
    });
    const [affectedRows] = await Model.update(
      { deletedAt: null },
      {
        ...options,
        where,
        allowRestore: true,
        includeDeleted: true,
      }
    );

    await Model.runHooks('afterBulkRestore', options);
    return affectedRows;
  };

  return Model;
}

module.exports = {
  attachSoftDelete,
  mergeWhere,
};
