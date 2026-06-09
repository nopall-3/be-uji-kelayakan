'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Car extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
      Car.hasMany(models.Rental, {
        foreignKey: 'car_id',
      });
    }
  }
  Car.init({
    name: DataTypes.STRING,
    brand: DataTypes.STRING,
    number_police: DataTypes.STRING,
    price: DataTypes.INTEGER,
    car_image: {
      type: DataTypes.STRING,
      get() {
        const rawValue = this.getDataValue('car_image');
        return rawValue ? `http://localhost:5000/uploads/${rawValue}` : null;
      },
    },
    status: DataTypes.ENUM('Available', 'Rented'),
    description: DataTypes.STRING
  }, {
    sequelize,
    modelName: 'Car',
  });
  return Car;
};
