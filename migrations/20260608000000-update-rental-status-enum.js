'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // MySQL Alter column to support new enum values
    await queryInterface.sequelize.query(`
      ALTER TABLE Rentals 
      MODIFY COLUMN status ENUM('pending', 'confirmed', 'rented', 'returned') NOT NULL DEFAULT 'pending';
    `);

    // Update existing records to lowercase to match the new enum structure
    await queryInterface.sequelize.query(`
      UPDATE Rentals SET status = LOWER(status);
    `);
  },

  async down (queryInterface, Sequelize) {
    // Revert the records back to TitleCase for old values
    await queryInterface.sequelize.query(`
      UPDATE Rentals SET status = 'Rented' WHERE status = 'rented';
    `);
    await queryInterface.sequelize.query(`
      UPDATE Rentals SET status = 'Returned' WHERE status = 'returned';
    `);

    // Revert enum constraint back to old version (assuming pending/confirmed are removed or changed)
    await queryInterface.sequelize.query(`
      ALTER TABLE Rentals 
      MODIFY COLUMN status ENUM('Rented', 'Returned') NOT NULL DEFAULT 'Rented';
    `);
  }
};
