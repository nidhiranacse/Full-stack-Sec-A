const { sequelize } = require('../config/database');
const { defineUserModel } = require('./User');
const { defineTaskModel } = require('./Task');

/**
 * Initializes all models and associations for a given Sequelize instance.
 */
function initModels(db = sequelize) {
  const User = defineUserModel(db);
  const Task = defineTaskModel(db);

  User.hasMany(Task, { foreignKey: 'userId', as: 'tasks' });
  Task.belongsTo(User, { foreignKey: 'userId', as: 'assignee' });

  return { sequelize: db, User, Task };
}

module.exports = {
  initModels,
};
