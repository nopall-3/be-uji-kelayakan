const express = require('express')
const app = express()
const port = 5000
const cors = require('cors')

// mencoba koneksi ke database serta menyambungkan model ke db
const db = require('./models')
const carRoutes = require('./routes/car.routes')
const rentalRoutes = require('./routes/rental.routes')
const returnRoutes = require('./routes/return.routes')
const authRoutes = require('./routes/auth.routes')
const { verifyToken } = require('./middlewares/auth')

db.sequelize.authenticate()
    .then(() => console.log("Database berhasil tersambung"))
    .catch(err => console.error(err))

const methodOverride = require('method-override');

// kelompok app.use disimpan diatas dari app.get atau listen
// app.use : memasang middleware atau menghubungkan route ke aplikasi
// express.json() : middleware umum, untuk mengakses json body pada payload (postman/input)
app.use(express.json())
app.use(methodOverride('_method'))
app.use(cors())
// membuat file yg tersimpan di folder uploads, bisa dimunculkan di browser nantinya
app.use('/uploads', express.static('uploads'))
// route path /cars penanganannya di carRoutes
app.use('/cars', verifyToken, carRoutes)
app.use('/rentals', verifyToken, rentalRoutes)
app.use('/returns', verifyToken, returnRoutes)
app.use('/auth', authRoutes)

app.get('/', (req, res) => {
  res.send('Coba Coba')
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
