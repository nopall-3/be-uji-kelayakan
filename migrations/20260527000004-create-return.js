'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Returns', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT
      },
      rental_id: {
        type: Sequelize.BIGINT
      },
      return_date: {
        type: Sequelize.DATE
      },
      car_condition: {
        type: Sequelize.ENUM('Good', 'Damaged')
      },
      penalty: {
        type: Sequelize.INTEGER
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });

    // membuat foreign key
    await queryInterface.addConstraint("Returns", {
      fields: ['rental_id'],
      type: 'foreign key',
      name: 'fk_returns_rental_id',
      references: {
        table: 'Rentals',
        field: 'id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Returns');
  }
};
