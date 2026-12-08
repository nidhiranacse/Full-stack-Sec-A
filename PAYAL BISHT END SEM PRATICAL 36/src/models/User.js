const { DataTypes } = require('sequelize');
const { attachSoftDelete } = require('../plugins/softDeleteHooks');

/**
 * Defines the User model with createdAt, updatedAt, and deletedAt timestamps
 * and attaches the soft-delete ORM hooks.
 */
function defineUserModel(sequelize) {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Name cannot be empty' },
        },
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true,
        validate: {
          isEmail: { msg: 'Must be a valid email address' },
        },
      },
      deletedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
      },
    },
    {
      tableName: 'users',
      timestamps: true, // Manages createdAt and updatedAt automatically
      paranoid: false, // Soft delete is handled explicitly via attachSoftDelete hooks
    }
  );

  return attachSoftDelete(User);
}

module.exports = { defineUserModel };
