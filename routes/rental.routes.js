const express = require('express')
const router = express.Router()

const rentalController = require('../controller/rental.controller')
const upload = require('../middlewares/upload')
const { verifyAdmin } = require('../middlewares/auth')

router.post('/', upload.none(), rentalController.createRental)
router.get('/export', verifyAdmin, rentalController.exportRentalsToExcel)
router.put('/:id/status', verifyAdmin, upload.none(), rentalController.updatePaymentStatus) 
router.put('/:id/rental-status', verifyAdmin, upload.none(), rentalController.updateRentalStatus)
router.get('/', rentalController.getRental)
router.get('/:id', rentalController.showRental)
router.delete('/:id', rentalController.cancelRental)

module.exports = router