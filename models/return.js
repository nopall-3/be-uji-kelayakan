'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Return extends Model {
    static associate(models) {
      // Hubungan Return ke Rental
      Return.belongsTo(models.Rental, {
        foreignKey: 'rental_id'
      });
    }
  }

  Return.init({
    rental_id: DataTypes.BIGINT,
    return_date: DataTypes.DATE,
    car_condition: DataTypes.ENUM('Good', 'Damaged'),
    penalty: DataTypes.INTEGER
  }, {
    sequelize,
    modelName: 'Return', // <-- KUNCI 1: Harus 'Return'
  });

  return Return;
};