'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Rental extends Model {
    static associate(models) {
      // Hubungan ke User & Car
      Rental.belongsTo(models.User, { foreignKey: 'user_id' });
      Rental.belongsTo(models.Car, { foreignKey: 'car_id' });
      
      // Hubungan ke Return
      Rental.hasOne(models.Return, {
        foreignKey: 'rental_id'
      });
    }
  }

  Rental.init({
    invoice_id: DataTypes.STRING,
    user_id: DataTypes.BIGINT,
    car_id: DataTypes.BIGINT,
    order_date: DataTypes.DATE,
    start_date: DataTypes.DATE,
    end_date: DataTypes.DATE,
    duration_days: DataTypes.INTEGER,
    total_payment: DataTypes.INTEGER,
    payment_status: DataTypes.ENUM('Unpaid', 'Paid'),
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'rented', 'returned'),
      allowNull: false, 
      defaultValue: 'pending'
    }
  }, {
    sequelize,
    modelName: 'Rental', // <-- KUNCI 2: Harus 'Rental'
  });

  return Rental;
};