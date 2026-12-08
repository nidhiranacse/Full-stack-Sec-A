const { DataTypes } = require('sequelize');
const { attachSoftDelete } = require('../plugins/softDeleteHooks');

/**
 * Defines the Task model with createdAt, updatedAt, and deletedAt timestamps
 * and attaches the soft-delete ORM hooks.
 */
function defineTaskModel(sequelize) {
  const Task = sequelize.define(
    'Task',
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Task title cannot be empty' },
        },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('pending', 'in_progress', 'completed'),
        allowNull: false,
        defaultValue: 'pending',
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      deletedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
      },
    },
    {
      tableName: 'tasks',
      timestamps: true, // Manages createdAt and updatedAt automatically
      paranoid: false, // Soft delete is handled explicitly via attachSoftDelete hooks
    }
  );

  return attachSoftDelete(Task);
}

module.exports = { defineTaskModel };
