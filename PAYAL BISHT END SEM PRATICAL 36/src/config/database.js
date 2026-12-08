const path = require('path');
const { Sequelize } = require('sequelize');

/**
 * Creates a Sequelize instance configured for SQLite.
 * Defaults to an in-memory database during tests and a local file otherwise.
 */
function createSequelize(options = {}) {
  const storage =
    options.storage ??
    (process.env.NODE_ENV === 'test'
      ? ':memory:'
      : path.join(__dirname, '..', '..', 'database.sqlite'));

  return new Sequelize({
    dialect: 'sqlite',
    storage,
    logging: options.logging ?? false,
  });
}

const sequelize = createSequelize();

module.exports = {
  sequelize,
  createSequelize,
};
