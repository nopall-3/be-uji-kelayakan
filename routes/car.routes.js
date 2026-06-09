const express = require('express')
// ini digunakan jika routing dibuat terpisah, bukan di definisikan langsung di app.js
const router = express.Router()

const carController = require('../controller/car.controller')
const upload = require('../middlewares/upload')
const { verifyAdmin } = require('../middlewares/auth')

router.post('/', verifyAdmin, upload.single('car_image'), carController.createCar)
router.get('/', carController.getCar);
router.get('/:id', carController.showCar);
router.put('/:id', verifyAdmin, upload.single('car_image'), carController.updateCar);
router.delete('/:id', verifyAdmin, carController.deleteCar);

module.exports = router