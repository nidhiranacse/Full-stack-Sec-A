const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { Op } = require('sequelize');
const { createSequelize } = require('../src/config/database');
const { initModels } = require('../src/models');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Sequelize Soft Delete ORM Hooks', () => {
  let db;
  let User;
  let Task;

  beforeEach(async () => {
    db = createSequelize({ storage: ':memory:' });
    ({ User, Task } = initModels(db));
    await db.sync({ force: true });
  });

  afterEach(async () => {
    await db.close();
  });

  it('sets createdAt and updatedAt automatically on creation with deletedAt = null', async () => {
    const task = await Task.create({ title: 'Initial task' });

    assert.ok(task.createdAt instanceof Date);
    assert.ok(task.updatedAt instanceof Date);
    assert.equal(task.deletedAt, null);
  });

  it('updates updatedAt on modification without changing createdAt or deletedAt', async () => {
    const task = await Task.create({ title: 'Before update' });
    const initialCreatedAt = task.createdAt.getTime();
    const initialUpdatedAt = task.updatedAt.getTime();

    await delay(15);
    await task.update({ title: 'After update', status: 'in_progress' });

    assert.equal(task.createdAt.getTime(), initialCreatedAt);
    assert.ok(task.updatedAt.getTime() > initialUpdatedAt);
    assert.equal(task.deletedAt, null);
  });

  it('soft deletes via destroy(), sets deletedAt & bumps updatedAt, and fires destroy hooks', async () => {
    const events = [];
    Task.addHook('beforeDestroy', 'testBeforeDestroy', (instance) => {
      events.push(`before:${instance.id}`);
    });
    Task.addHook('afterDestroy', 'testAfterDestroy', (instance) => {
      events.push(`after:${instance.id}:${instance.deletedAt !== null}`);
    });

    const task = await Task.create({ title: 'Soft delete me' });
    const beforeUpdateTs = task.updatedAt.getTime();

    await delay(15);
    await task.destroy();

    assert.ok(task.deletedAt instanceof Date);
    assert.ok(task.updatedAt.getTime() > beforeUpdateTs);
    assert.deepEqual(events, [`before:${task.id}`, `after:${task.id}:true`]);

    // Confirm row still exists in DB when includeDeleted is true
    const raw = await Task.findByPk(task.id, { includeDeleted: true });
    assert.ok(raw);
    assert.ok(raw.deletedAt instanceof Date);
  });

  it('excludes soft-deleted records by default across findAll, findOne, findByPk, findAndCountAll, and count', async () => {
    const t1 = await Task.create({ title: 'Active 1', status: 'pending' });
    const t2 = await Task.create({ title: 'Deleted 2', status: 'pending' });
    const t3 = await Task.create({ title: 'Active 3', status: 'completed' });

    await t2.destroy();

    const all = await Task.findAll({ order: [['id', 'ASC']] });
    assert.deepEqual(
      all.map((t) => t.id),
      [t1.id, t3.id]
    );

    const byPk = await Task.findByPk(t2.id);
    assert.equal(byPk, null);

    const one = await Task.findOne({ where: { title: 'Deleted 2' } });
    assert.equal(one, null);

    const { count: facCount, rows: facRows } = await Task.findAndCountAll({
      where: {
        [Op.or]: [{ status: 'pending' }, { status: 'completed' }],
      },
    });
    assert.equal(facCount, 2);
    assert.equal(facRows.length, 2);

    const total = await Task.count();
    assert.equal(total, 2);
  });

  it('supports includeDeleted and onlyDeleted query options', async () => {
    const t1 = await Task.create({ title: 'Active' });
    const t2 = await Task.create({ title: 'Soft Deleted' });
    await t2.destroy();

    const allWithDeleted = await Task.findAll({
      includeDeleted: true,
      order: [['id', 'ASC']],
    });
    assert.deepEqual(
      allWithDeleted.map((t) => t.id),
      [t1.id, t2.id]
    );

    const onlyDeleted = await Task.findAll({ onlyDeleted: true });
    assert.deepEqual(
      onlyDeleted.map((t) => t.id),
      [t2.id]
    );

    const deletedCount = await Task.count({ onlyDeleted: true });
    assert.equal(deletedCount, 1);
  });

  it('prevents updating soft-deleted records directly and excludes them from bulk updates', async () => {
    const t1 = await Task.create({ title: 'Active', status: 'pending' });
    const t2 = await Task.create({ title: 'Deleted', status: 'pending' });
    await t2.destroy();

    await assert.rejects(
      async () => t2.update({ title: 'Should fail' }),
      /Cannot update soft-deleted Task record/
    );

    const [updatedRows] = await Task.update(
      { status: 'completed' },
      { where: { status: 'pending' } }
    );
    assert.equal(updatedRows, 1);

    const reloadedDeleted = await Task.findByPk(t2.id, { includeDeleted: true });
    assert.equal(reloadedDeleted.status, 'pending');

    const reloadedActive = await Task.findByPk(t1.id);
    assert.equal(reloadedActive.status, 'completed');
  });

  it('restores soft-deleted records via restore() and makes them visible again', async () => {
    const hooks = [];
    Task.addHook('beforeRestore', 'testBeforeRestore', (inst) => {
      hooks.push(`before:${inst.id}`);
    });
    Task.addHook('afterRestore', 'testAfterRestore', (inst) => {
      hooks.push(`after:${inst.id}:${inst.deletedAt === null}`);
    });

    const task = await Task.create({ title: 'Restorable' });
    await task.destroy();
    assert.equal(await Task.findByPk(task.id), null);

    await delay(15);
    const deletedTs = task.updatedAt.getTime();
    await task.restore();

    assert.equal(task.deletedAt, null);
    assert.ok(task.updatedAt.getTime() > deletedTs);
    assert.deepEqual(hooks, [`before:${task.id}`, `after:${task.id}:true`]);

    const found = await Task.findByPk(task.id);
    assert.ok(found);
    assert.equal(found.title, 'Restorable');
  });

  it('supports bulk soft delete, bulk restore, and permanent hard delete with force: true', async () => {
    await Task.create({ title: 'Batch A', status: 'pending' });
    await Task.create({ title: 'Batch B', status: 'pending' });
    const keep = await Task.create({ title: 'Keep C', status: 'completed' });

    const softDeletedCount = await Task.destroy({ where: { status: 'pending' } });
    assert.equal(softDeletedCount, 2);
    assert.equal(await Task.count(), 1);
    assert.equal(await Task.count({ includeDeleted: true }), 3);

    const restoredCount = await Task.restore({ where: { status: 'pending' } });
    assert.equal(restoredCount, 2);
    assert.equal(await Task.count(), 3);

    await keep.destroy({ force: true });
    assert.equal(await Task.count({ includeDeleted: true }), 2);
    assert.equal(await Task.findByPk(keep.id, { includeDeleted: true }), null);
  });

  it('excludes soft-deleted associated records when using include', async () => {
    const user = await User.create({ name: 'Payal', email: 'payal@example.com' });
    const task = await Task.create({ title: 'Linked task', userId: user.id });

    await user.destroy();

    const fetched = await Task.findByPk(task.id, {
      include: [{ model: User, as: 'assignee' }],
    });

    assert.ok(fetched);
    assert.equal(fetched.assignee, null);

    const fetchedWithDeleted = await Task.findByPk(task.id, {
      include: [{ model: User, as: 'assignee', includeDeleted: true }],
    });
    assert.ok(fetchedWithDeleted.assignee);
    assert.equal(fetchedWithDeleted.assignee.id, user.id);
  });
});
