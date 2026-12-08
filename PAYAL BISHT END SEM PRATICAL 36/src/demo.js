const { createSequelize } = require('./config/database');
const { initModels } = require('./models');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function formatRecord(record) {
  return {
    id: record.id,
    title: record.title,
    status: record.status,
    createdAt: record.createdAt?.toISOString() ?? null,
    updatedAt: record.updatedAt?.toISOString() ?? null,
    deletedAt: record.deletedAt ? record.deletedAt.toISOString() : null,
  };
}

async function runDemo() {
  const db = createSequelize({ storage: ':memory:' });
  const { User, Task } = initModels(db);
  await db.sync({ force: true });

  console.log('=== Soft Delete with Sequelize ORM Hooks Demo ===\n');

  // 1. Create User and Tasks
  const user = await User.create({
    name: 'Payal Bisht',
    email: 'payal.bisht@example.com',
  });

  const task1 = await Task.create({
    title: 'Implement ORM soft-delete hooks',
    description: 'Add beforeFind, beforeCount, beforeDestroy, and restore hooks',
    status: 'in_progress',
    userId: user.id,
  });

  const task2 = await Task.create({
    title: 'Write unit & API tests',
    description: 'Verify deleted records are excluded by default',
    status: 'pending',
    userId: user.id,
  });

  console.log('1. Created tasks (createdAt & updatedAt populated, deletedAt = null):');
  console.table([formatRecord(task1), formatRecord(task2)]);

  // 2. Update task1 so updatedAt advances
  await delay(20);
  await task1.update({ status: 'completed' });
  console.log('2. Updated task #1 (updatedAt changed, deletedAt still null):');
  console.table([formatRecord(task1)]);

  // 3. Soft-delete task2 via destroy() hook
  await delay(20);
  await task2.destroy();
  console.log('3. Soft-deleted task #2 via destroy() (deletedAt & updatedAt updated):');
  console.table([formatRecord(task2)]);

  // 4. Default query excludes soft-deleted records automatically
  const activeTasks = await Task.findAll({ order: [['id', 'ASC']] });
  const activeCount = await Task.count();
  console.log(`4. Default Task.findAll() & Task.count() -> ${activeCount} active task(s):`);
  console.table(activeTasks.map(formatRecord));

  // 5. Query with includeDeleted: true shows all records
  const allTasks = await Task.findAll({ includeDeleted: true, order: [['id', 'ASC']] });
  console.log('5. Task.findAll({ includeDeleted: true }) -> shows both active & deleted:');
  console.table(allTasks.map(formatRecord));

  // 6. Restore soft-deleted task #2
  await delay(20);
  await task2.restore();
  const afterRestore = await Task.findAll({ order: [['id', 'ASC']] });
  console.log('6. After task2.restore() -> deletedAt reset to null, back in default queries:');
  console.table(afterRestore.map(formatRecord));

  // 7. Permanent hard delete with { force: true }
  await task2.destroy({ force: true });
  const remaining = await Task.findAll({ includeDeleted: true, order: [['id', 'ASC']] });
  console.log('7. After task2.destroy({ force: true }) -> permanently removed from DB:');
  console.table(remaining.map(formatRecord));

  await db.close();
}

runDemo().catch((err) => {
  console.error(err);
  process.exit(1);
});
