const Validator = require("fastest-validator");
const v = new Validator();
const { response } = require("../helpers/response.formatter");
const { Car, Rental } = require("../models");
const fs = require('fs');
const path = require('path');

module.exports = {
    createCar : async (req, res) => {
        try {
            const { name, brand, number_police, price, status, description } = req.body;

            // schema validasi data
            const schema = {
                name: { type: "string", min: 3 },
                brand: { type: "string" },
                number_police: { type: "string" },
                price: { type: "number", positive: true, integer: true },
                status: { type: "enum", values: ["Available", "Rented"] },
            }

            const data = {
                name: name,
                brand: brand,
                number_police: number_police,
                price: Number(price), 
                status: status,
            }

            const validate = v.validate(data, schema);
            if (validate.length > 0) {
                return res.status(400).json(response(400, 'error validasi', validate));
            }
            if (!req.file) {
                return res.status(400).json(response(400, 'gambar tidak boleh kosong'));
            }

            const car = await Car.create({
                name: data.name,
                brand: data.brand,
                number_police: data.number_police,
                price: data.price,
                car_image: req.file.filename,
                status: data.status,
                description: description
            });
            return res.status(201).json(response(201, 'created', car));
        } catch (error) {
            return res.status(500).json(response(500, 'server error', error.message));
        }
    },

    getCar : async (req, res) => {
        try {
            const cars = await Car.findAll();
            return res.status(200).json(response(200, 'success', cars));
        } catch (error) {
            return res.status(500).json(response(500, 'server error', error.message));
        }
    },

    showCar : async (req, res) => {
        try {
            const { id } = req.params;

            const car = await Car.findByPk(id);
            return res.status(200).json(response(200, 'success', car));
        } catch (error) {
            return res.status(500).json(response(500, 'server error', error.message));
        }
    },

    updateCar : async (req, res) => {
        try {
            const { id } = req.params;
            const { name, brand, number_police, price, status, description } = req.body;

            // validasi data
            const schema = {
                name: { type: "string", min: 3 },
                brand: { type: "string" },
                number_police: { type: "string" },
                price: { type: "number", positive: true, integer: true },
                status: { type: "enum", values: ["Available", "Rented"] },
            }
            const data = {
                name: name,
                brand: brand,
                number_police: number_police,
                price: Number(price),
                status: status,
            }
            const validate = v.validate(data, schema);
            if (validate.length > 0) {
                return res.status(400).json(response(400, 'error validasi', validate));
            }

            const car = await Car.findByPk(id);
            if (!car) {
                return res.status(404).json(response(404, 'data not found'));
            }

            if (req.file) {
                const rawImageName = car.getDataValue('car_image');
                const oldFilePath = path.join(process.cwd(), 'uploads', rawImageName);
                if (fs.existsSync(oldFilePath)) {
                    fs.unlinkSync(oldFilePath); 
                }
            }
            const updateProcess = await Car.update({
                name: name,
                brand: brand,
                number_police: number_police,
                price: Number(price),
                car_image: (req.file ? req.file.filename : car.getDataValue('car_image')),
                status: status,
                description: description
            }, {
                where: {id: id}
            });
            
            const carUpdated = await Car.findByPk(id);
            return res.status(200).json(response(200, 'updated', carUpdated));
        } catch (error) {
            return res.status(500).json(response(500, 'server error', error.message));
        }
    },

    deleteCar : async (req, res) => {
        try {
            const { id } = req.params;
            // include : mengambil relasi melalui model, pastikan sudah didaftarkan di model terkait
            const car = await Car.findByPk(id, { include : Rental });
            // relasi bertipe hasMany, jika kosong berupa [] = length 0
            if (car.Rentals.length == 0) {
                // hapus gambar
                const rawImageName = car.getDataValue('car_image');
                const oldFilePath = path.join(process.cwd(), 'uploads', rawImageName);
                if (fs.existsSync(oldFilePath)) {
                    fs.unlinkSync(oldFilePath); 
                }
                // hapus data jika tidak ada relasi
                const deleteProcess = await Car.destroy({
                    where: {id: id}
                });
                return res.status(200).json(response(200, 'deleted'));
            } else {
                return res.status(400).json(response(400, 'Mobil sudah terkait dengan data rental'));
            }
        } catch (error) {
            return res.status(500).json(response(500, 'server error', error.message));
        }
    }
}
