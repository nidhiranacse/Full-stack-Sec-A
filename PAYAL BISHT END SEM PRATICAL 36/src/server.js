const { createSequelize } = require('./config/database');
const { initModels } = require('./models');
const { createApp } = require('./app');

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const db = createSequelize();
  const models = initModels(db);

  await db.sync();

  const app = createApp(models);
  app.listen(port, () => {
    console.log(`Soft Delete API server running at http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
