const express = require('express')
const router = express.Router()
const upload = require('../middlewares/upload')
const authController = require('../controller/auth.controller')
const { verifyToken, verifyAdmin } = require('../middlewares/auth')

// POST & PUT pakai upload.none() karena menerima request body / form-data
router.post('/login', upload.none(), authController.login)
router.post('/register', upload.none(), authController.register)

router.put('/users/:id', verifyToken, verifyAdmin, upload.none(), authController.updateUser)
router.get('/users', verifyToken, verifyAdmin, authController.getAllUsers)
router.get('/users/:id', verifyToken, verifyAdmin, authController.getUserDetail)
router.delete('/users/:id', verifyToken, verifyAdmin, authController.deleteUser)

module.exports = router
