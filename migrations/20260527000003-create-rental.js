'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Rentals', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.BIGINT
      },
      invoice_id: {
        type: Sequelize.STRING,
        unique: true
      },
      user_id: {
        type: Sequelize.BIGINT
      },
      car_id: {
        type: Sequelize.BIGINT
      },
      order_date: {
        type: Sequelize.DATE
      },
      start_date: {
        type: Sequelize.DATE
      },
      end_date: {
        type: Sequelize.DATE
      },
      duration_days: {
        type: Sequelize.INTEGER
      },
      total_payment: {
        type: Sequelize.INTEGER
      },
      payment_status: {
        type: Sequelize.ENUM('Unpaid', 'Paid')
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

    // membuat foreign key user_id
    await queryInterface.addConstraint("Rentals", {
      fields: ['user_id'],
      type: 'foreign key',
      name: 'fk_rentals_user_id',
      references: {
        table: 'Users',
        field: 'id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });

    // membuat foreign key car_id
    await queryInterface.addConstraint("Rentals", {
      fields: ['car_id'],
      type: 'foreign key',
      name: 'fk_rentals_car_id',
      references: {
        table: 'Cars',
        field: 'id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Rentals');
  }
};
