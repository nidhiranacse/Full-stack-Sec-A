const express = require('express');
const { initModels } = require('./models');

/**
 * Parses boolean query flags like ?includeDeleted=true or ?force=1.
 */
function parseBooleanFlag(value) {
  return value === 'true' || value === '1';
}

/**
 * Registers standard CRUD + soft-delete/restore routes for a Sequelize model.
 */
function registerSoftDeleteRoutes(router, Model, options = {}) {
  const {
    include = [],
    pickCreateFields,
    pickUpdateFields,
    resourceName = Model.name.toLowerCase(),
  } = options;

  // List records (excludes soft-deleted records by default via beforeFind hook)
  router.get('/', async (req, res, next) => {
    try {
      const includeDeleted = parseBooleanFlag(req.query.includeDeleted);
      const onlyDeleted = parseBooleanFlag(req.query.onlyDeleted);

      const records = await Model.findAll({
        include,
        includeDeleted,
        onlyDeleted,
        order: [['id', 'ASC']],
      });

      res.json({
        count: records.length,
        includeDeleted,
        onlyDeleted,
        data: records,
      });
    } catch (err) {
      next(err);
    }
  });

  // Dedicated trash endpoint (returns only soft-deleted records)
  router.get('/trash', async (req, res, next) => {
    try {
      const records = await Model.findAll({
        include,
        onlyDeleted: true,
        order: [['deletedAt', 'DESC']],
      });

      res.json({
        count: records.length,
        data: records,
      });
    } catch (err) {
      next(err);
    }
  });

  // Fetch single record by ID (returns 404 when soft-deleted unless ?includeDeleted=true)
  router.get('/:id', async (req, res, next) => {
    try {
      const includeDeleted = parseBooleanFlag(req.query.includeDeleted);
      const record = await Model.findByPk(req.params.id, {
        include,
        includeDeleted,
      });

      if (!record) {
        return res.status(404).json({ error: `${resourceName} not found` });
      }

      return res.json({ data: record });
    } catch (err) {
      return next(err);
    }
  });

  // Create a new record (createdAt and updatedAt set automatically; deletedAt is null)
  router.post('/', async (req, res, next) => {
    try {
      const payload = pickCreateFields ? pickCreateFields(req.body) : req.body;
      const created = await Model.create(payload);
      return res.status(201).json({ data: created });
    } catch (err) {
      return next(err);
    }
  });

  // Update an active record (bumps updatedAt; soft-deleted records are excluded/blocked)
  router.patch('/:id', async (req, res, next) => {
    try {
      const record = await Model.findByPk(req.params.id);
      if (!record) {
        return res.status(404).json({ error: `${resourceName} not found` });
      }

      const updates = pickUpdateFields ? pickUpdateFields(req.body) : req.body;
      await record.update(updates);
      return res.json({ data: record });
    } catch (err) {
      return next(err);
    }
  });

  // Soft delete by default; pass ?force=true for permanent hard delete
  router.delete('/:id', async (req, res, next) => {
    try {
      const force = parseBooleanFlag(req.query.force);
      const record = await Model.findByPk(req.params.id, {
        includeDeleted: force,
      });

      if (!record) {
        return res.status(404).json({ error: `${resourceName} not found` });
      }

      await record.destroy({ force });
      return res.json({
        message: force
          ? `${resourceName} permanently deleted`
          : `${resourceName} soft deleted`,
        force,
        data: force ? null : record,
      });
    } catch (err) {
      return next(err);
    }
  });

  // Restore a soft-deleted record (sets deletedAt back to null and updates updatedAt)
  router.post('/:id/restore', async (req, res, next) => {
    try {
      const record = await Model.findByPk(req.params.id, {
        includeDeleted: true,
      });

      if (!record) {
        return res.status(404).json({ error: `${resourceName} not found` });
      }

      if (record.deletedAt === null) {
        return res.status(409).json({ error: `${resourceName} is not deleted` });
      }

      await record.restore();
      return res.json({
        message: `${resourceName} restored`,
        data: record,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

/**
 * Builds and returns a configured Express application.
 */
function createApp(models) {
  const { User, Task } = models || initModels();
  const app = express();

  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', softDeleteHooks: 'enabled' });
  });

  const userRouter = express.Router();
  registerSoftDeleteRoutes(userRouter, User, {
    resourceName: 'User',
    pickCreateFields: ({ name, email }) => ({ name, email }),
    pickUpdateFields: ({ name, email }) => {
      const fields = {};
      if (name !== undefined) fields.name = name;
      if (email !== undefined) fields.email = email;
      return fields;
    },
  });

  const taskRouter = express.Router();
  registerSoftDeleteRoutes(taskRouter, Task, {
    resourceName: 'Task',
    include: [{ model: User, as: 'assignee', attributes: ['id', 'name', 'email'] }],
    pickCreateFields: ({ title, description, status, userId }) => ({
      title,
      description,
      status,
      userId,
    }),
    pickUpdateFields: ({ title, description, status, userId }) => {
      const fields = {};
      if (title !== undefined) fields.title = title;
      if (description !== undefined) fields.description = description;
      if (status !== undefined) fields.status = status;
      if (userId !== undefined) fields.userId = userId;
      return fields;
    },
  });

  app.use('/api/users', userRouter);
  app.use('/api/tasks', taskRouter);

  // Centralized error handler
  app.use((err, _req, res, _next) => {
    if (
      err.name === 'SequelizeValidationError' ||
      err.name === 'SequelizeUniqueConstraintError'
    ) {
      return res.status(400).json({
        error: err.errors?.map((e) => e.message).join(', ') || err.message,
      });
    }
    return res.status(500).json({ error: err.message || 'Internal Server Error' });
  });

  return app;
}

module.exports = { createApp };
