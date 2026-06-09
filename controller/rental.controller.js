const { Rental, Car, User, Return } = require("../models");
const Validator = require("fastest-validator");
const v = new Validator();
const crypto = require("crypto");
const ExcelJS = require("exceljs");

const response = (status, message, data = null) => ({ status, message, data });

module.exports = {
  createRental: async (req, res) => {
    try {
      const { car_id, user_id, start_date, end_date, duration_days } = req.body;

      const schema = {
        car_id: { type: "number", positive: true },
        user_id: { type: "number", positive: true, optional: true },
        start_date: { type: "date" },
        end_date: { type: "date" },
        duration_days: { type: "number", positive: true, integer: true },
      };

      const data = {
        car_id: Number(car_id),
        user_id: user_id ? Number(user_id) : null,
        start_date: new Date(start_date),
        end_date: new Date(end_date),
        duration_days: Number(duration_days),
      };

      const validate = v.validate(data, schema);
      if (validate.length > 0) {
        return res.status(400).json(response(400, "error validasi", validate));
      }

      const car = await Car.findByPk(car_id);
      if (!car) {
        return res.status(404).json(response(404, "Mobil tidak ditemukan"));
      }
      if (car.status !== "Available") {
        return res.status(400).json(response(400, "Mobil sedang disewa / tidak tersedia"));
      }

      const invoice_id = "INV-" + crypto.randomBytes(4).toString("hex").toUpperCase();
      const total_payment = car.price * data.duration_days;

      const finalUserId = data.user_id || req.userId;
      if (!finalUserId) {
        return res.status(400).json(response(400, "User ID tidak terdeteksi"));
      }

      const createProcess = await Rental.create({
        invoice_id: invoice_id,
        user_id: finalUserId,
        car_id: data.car_id,
        order_date: new Date(),
        start_date: data.start_date,
        end_date: data.end_date,
        duration_days: data.duration_days,
        total_payment: total_payment,
        payment_status: "Unpaid",
        status: "pending"
      });

      await Car.update({ status: "Rented" }, { where: { id: car_id } });

      const rental = await Rental.findByPk(createProcess.id, {
        include: [Car, User],
      });
      return res.status(201).json(response(201, "Transaksi rental berhasil dibuat", rental));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  getRental: async (req, res) => {
    try {
      const data = await Rental.findAll({
        include: [{ model: Car }, { model: User }],
        order: [["createdAt", "DESC"]],
      });
      return res.status(200).json(response(200, "Berhasil mengambil semua data rental", data));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  showRental: async (req, res) => {
    try {
      const { id } = req.params;
      const data = await Rental.findByPk(id, {
        include: [{ model: Car }, { model: User }],
      });

      if (!data) {
        return res.status(404).json(response(404, "Data rental tidak ditemukan"));
      }
      return res.status(200).json(response(200, "Berhasil mengambil detail rental", data));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  updatePaymentStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { payment_status } = req.body;

      if (!["Unpaid", "Paid"].includes(payment_status)) {
        return res.status(400).json(response(400, "Status pembayaran tidak valid"));
      }

      const rental = await Rental.findByPk(id);
      if (!rental) {
        return res.status(404).json(response(404, "Data rental tidak ditemukan"));
      }

      await Rental.update({ payment_status: payment_status }, { where: { id: id } });
      const rentalUpdated = await Rental.findByPk(id, { include: [Car, User] });

      return res.status(200).json(response(200, "Status pembayaran berhasil diperbarui", rentalUpdated));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  updateRentalStatus: async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!["pending", "confirmed", "rented", "returned"].includes(status)) {
        return res.status(400).json(response(400, "Status rental tidak valid"));
      }

      const rental = await Rental.findByPk(id);
      if (!rental) {
        return res.status(404).json(response(404, "Data rental tidak ditemukan"));
      }

      await Rental.update({ status: status }, { where: { id: id } });
      const rentalUpdated = await Rental.findByPk(id, { include: [Car, User] });

      return res.status(200).json(response(200, "Status rental berhasil diperbarui", rentalUpdated));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  cancelRental: async (req, res) => {
    try {
      const { id } = req.params;
      const rental = await Rental.findByPk(id);
      if (!rental) {
        return res.status(404).json(response(404, "Transaksi tidak ditemukan"));
      }

      await Car.update({ status: "Available" }, { where: { id: rental.car_id } });
      await Rental.destroy({ where: { id: id } });

      return res.status(200).json(response(200, "Transaksi sewa berhasil dibatalkan dan mobil kembali Available"));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  exportRentalsToExcel: async (req, res) => {
    try {
      const rentals = await Rental.findAll({
        include: [
          { model: Car },
          { model: User },
          { model: Return },
        ],
      });

      if (!rentals || rentals.length === 0) {
        return res.status(404).json(response(404, "Tidak ada data transaksi untuk diexport"));
      }

      const workbook = new ExcelJS.Workbook(); 
      const worksheet = workbook.addWorksheet("sheet1"); 

      worksheet.columns = [
        { header: "No", key: "no" },
        { header: "Invoice ID", key: "invoice_id" },
        { header: "Customer", key: "customer" },
        { header: "Mobil", key: "car" },
        { header: "Durasi Hari", key: "duration" },
        { header: "Total Bayar", key: "total" },
        { header: "Status", key: "status" },
        { header: "Tanggal Kembali", key: "return_date" },
        { header: "Kondisi Mobil", key: "condition" },
        { header: "Denda", key: "penalty" },
      ];

      rentals.forEach((rental, index) => {
        worksheet.addRow({
          no: index + 1,
          invoice_id: rental.invoice_id,
          customer: rental.User ? rental.User.name : "-",
          car: rental.Car ? rental.Car.name : "-",
          duration: rental.duration_days,
          total: rental.total_payment,
          status: rental.status,
          return_date: rental.Return ? rental.Return.return_date : "-",
          condition: rental.Return ? rental.Return.car_condition : "-",
          penalty: rental.Return ? rental.Return.penalty : 0,
        });
      });

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", "attachment; filename=report.xlsx");

      await workbook.xlsx.write(res);
      return res.end();
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },
};