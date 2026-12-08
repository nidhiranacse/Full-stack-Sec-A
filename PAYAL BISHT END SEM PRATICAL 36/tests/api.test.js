const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createSequelize } = require('../src/config/database');
const { initModels } = require('../src/models');
const { createApp } = require('../src/app');

describe('Soft Delete REST API Integration Tests', () => {
  let db;
  let app;

  beforeEach(async () => {
    db = createSequelize({ storage: ':memory:' });
    const models = initModels(db);
    await db.sync({ force: true });
    app = createApp(models);
  });

  afterEach(async () => {
    await db.close();
  });

  it('supports create, soft-delete, default exclusion, trash view, restore, and force delete', async () => {
    const health = await request(app).get('/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.status, 'ok');

    // Create two tasks
    const create1 = await request(app)
      .post('/api/tasks')
      .send({ title: 'Task Alpha', status: 'pending' });
    assert.equal(create1.status, 201);
    assert.ok(create1.body.data.createdAt);
    assert.ok(create1.body.data.updatedAt);
    assert.equal(create1.body.data.deletedAt, null);

    const create2 = await request(app)
      .post('/api/tasks')
      .send({ title: 'Task Beta', status: 'in_progress' });
    assert.equal(create2.status, 201);

    const id1 = create1.body.data.id;
    const id2 = create2.body.data.id;

    // Soft-delete Task Alpha
    const delRes = await request(app).delete(`/api/tasks/${id1}`);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.force, false);
    assert.ok(delRes.body.data.deletedAt);

    // Default GET /api/tasks excludes Task Alpha
    const listActive = await request(app).get('/api/tasks');
    assert.equal(listActive.status, 200);
    assert.equal(listActive.body.count, 1);
    assert.equal(listActive.body.data[0].id, id2);

    // GET /api/tasks/:id returns 404 for soft-deleted Task Alpha
    const getDeleted = await request(app).get(`/api/tasks/${id1}`);
    assert.equal(getDeleted.status, 404);

    // PATCH /api/tasks/:id returns 404 for soft-deleted Task Alpha
    const patchDeleted = await request(app)
      .patch(`/api/tasks/${id1}`)
      .send({ title: 'Cannot edit' });
    assert.equal(patchDeleted.status, 404);

    // GET /api/tasks/trash lists only Task Alpha
    const trash = await request(app).get('/api/tasks/trash');
    assert.equal(trash.status, 200);
    assert.equal(trash.body.count, 1);
    assert.equal(trash.body.data[0].id, id1);

    // GET /api/tasks?includeDeleted=true lists both
    const withDeleted = await request(app).get('/api/tasks?includeDeleted=true');
    assert.equal(withDeleted.status, 200);
    assert.equal(withDeleted.body.count, 2);

    // Restore Task Alpha
    const restoreRes = await request(app).post(`/api/tasks/${id1}/restore`);
    assert.equal(restoreRes.status, 200);
    assert.equal(restoreRes.body.data.deletedAt, null);

    // Now GET /api/tasks includes both again
    const listAfterRestore = await request(app).get('/api/tasks');
    assert.equal(listAfterRestore.status, 200);
    assert.equal(listAfterRestore.body.count, 2);

    // Permanent hard delete with ?force=true
    const forceDel = await request(app).delete(`/api/tasks/${id1}?force=true`);
    assert.equal(forceDel.status, 200);
    assert.equal(forceDel.body.force, true);

    const finalAll = await request(app).get('/api/tasks?includeDeleted=true');
    assert.equal(finalAll.status, 200);
    assert.equal(finalAll.body.count, 1);
    assert.equal(finalAll.body.data[0].id, id2);
  });
});
