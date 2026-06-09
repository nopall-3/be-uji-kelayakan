'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // Menambahkan kolom status ke tabel Rentals
    await queryInterface.addColumn('Rentals', 'status', {
      type: Sequelize.ENUM('Rented', 'Returned'),
      allowNull: false,
      defaultValue: 'Rented' // Default-nya Rented pas pertama kali sewa dibuat
    });
  },

  async down (queryInterface, Sequelize) {
    // Menghapus kolom status jika melakukan undo migration
    await queryInterface.removeColumn('Rentals', 'status');
    // Menghapus tipe ENUM dari database (khusus PostgreSQL/MySQL biar bersih)
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_Rentals_status";');
  }
};