const express = require("express")
const router = express.Router()

const upload = require('../middlewares/upload')
const returnController = require('../controller/return.controller')
const { verifyAdmin } = require('../middlewares/auth')

router.post('/', verifyAdmin, upload.none(), returnController.createReturn)
router.get('/', returnController.getReturn)
router.get('/export', verifyAdmin, returnController.exportReturnToExcel)
router.put('/:id', verifyAdmin, upload.none(), returnController.updateReturn)
router.delete('/:id', verifyAdmin, returnController.deleteReturn)

module.exports = router