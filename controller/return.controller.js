const Validator = require("fastest-validator");
const v = new Validator();
const { response } = require("../helpers/response.formatter");
const { Rental, Return, Car, User, sequelize } = require("../models");
const ExcelJS = require("exceljs");

module.exports = {
  createReturn: async (req, res) => {
    try {
      const { rental_id, return_date, car_condition, penalty } = req.body;

      const schema = {
        rental_id: { type: "number", positive: true },
        return_date: { type: "date" },
        car_condition: { type: "enum", values: ["Good", "Damaged"] },
        penalty: { type: "number", integer: true },
      };

      const data = {
        rental_id: Number(rental_id),
        return_date: new Date(return_date),
        car_condition: car_condition,
        penalty: Number(penalty),
      };

      const validate = v.validate(data, schema);
      if (validate.length > 0) {
        return res.status(400).json(response(400, "error validasi", validate));
      }

      const rental = await Rental.findByPk(rental_id);
      if (!rental) {
        return res
          .status(404)
          .json(response(404, "Data transaksi rental tidak ditemukan"));
      }

      const existingReturn = await Return.findOne({ where: { rental_id } });
      if (rental.status === "returned" || existingReturn) {
        return res
          .status(400)
          .json(
            response(
              400,
              "Mobil pada transaksi ini sudah dikembalikan sebelumnya!",
            ),
          );
      }

      const t = await sequelize.transaction();
      try {
        await Return.create(data, { transaction: t });

        await Rental.update(
          { payment_status: "Paid", status: "returned" },
          { where: { id: rental_id }, transaction: t },
        );

        await Car.update(
          { status: "Available" },
          { where: { id: rental.car_id }, transaction: t },
        );

        await t.commit();

        const rentalUpdated = await Rental.findByPk(rental_id);
        return res
          .status(201)
          .json(
            response(201, "Proses pengembalian sukses dicatat", rentalUpdated),
          );
      } catch (error) {
        await t.rollback();
        return res
          .status(500)
          .json(response(500, "transaction error", error.message));
      }
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  getReturn: async (req, res) => {
    try {
      const returns = await Return.findAll();
      const rentals = await Rental.findAll();

      const result = returns.map((ret) => {
        const matched = rentals.find((r) => r.id === ret.rental_id);
        return {
          ...ret.dataValues,
          Rental: matched ? matched.dataValues : null,
        };
      });

      return res.status(200).json(response(200, "success", result));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  // 3. EDIT RETURN
  updateReturn: async (req, res) => {
    try {
      const { id } = req.params;
      const { car_condition, penalty } = req.body;

      const schema = {
        car_condition: {
          type: "enum",
          values: ["Good", "Damaged"],
          optional: true,
        },
        penalty: {
          type: "number",
          integer: true,
          optional: true,
          convert: true,
        },
      };

      const validate = v.validate(req.body, schema);
      if (validate.length > 0) {
        return res
          .status(400)
          .json(response(400, "error validasi edit", validate));
      }

      const returnData = await Return.findByPk(id);
      if (!returnData) {
        return res
          .status(404)
          .json(response(404, "Data pengembalian tidak ditemukan"));
      }

      let dataUpdate = {};
      if (car_condition) dataUpdate.car_condition = car_condition;
      if (penalty !== undefined) dataUpdate.penalty = Number(penalty);

      await Return.update(dataUpdate, { where: { id: id } });
      return res
        .status(200)
        .json(response(200, "Data pengembalian berhasil diperbarui"));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  // 4. HAPUS RETURN (Bypass Include)
  deleteReturn: async (req, res) => {
    try {
      const { id } = req.params;

      const returnData = await Return.findByPk(id);
      if (!returnData) {
        return res.status(404).json(response(404, "Data tidak ditemukan"));
      }

      const rentalData = await Rental.findByPk(returnData.rental_id);
      if (rentalData && rentalData.status !== "returned") {
        return res
          .status(400)
          .json(
            response(
              400,
              "Gagal menghapus! Status rental ini belum dinyatakan dikembalikan.",
            ),
          );
      }

      const rentalId = returnData.rental_id;
      const carId = rentalData ? rentalData.car_id : null;

      const t = await sequelize.transaction();
      try {
        await Return.destroy({ where: { id: id }, transaction: t });

        await Rental.update(
          { status: "rented", payment_status: "Unpaid" },
          { where: { id: rentalId }, transaction: t },
        );

        if (carId) {
          await Car.update(
            { status: "Rented" },
            { where: { id: carId }, transaction: t },
          );
        }

        await t.commit();
        return res
          .status(200)
          .json(
            response(
              200,
              "Data pengembalian sukses dihapus, status di-rollback.",
            ),
          );
      } catch (error) {
        await t.rollback();
        return res
          .status(500)
          .json(response(500, "transaction error saat hapus", error.message));
      }
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  // 5. EXPORT EXCEL (Berdikari Tanpa Relasi Sequelize)
  exportReturnToExcel: async (req, res) => {
    try {
      const returns = await Return.findAll();

      if (!returns || returns.length === 0) {
        return res
          .status(404)
          .json(response(404, "Tidak ada data pengembalian untuk diexport"));
      }

      const rentals = await Rental.findAll({
        include: [{ model: Car }],
      });

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("sheet1");

      worksheet.columns = [
        { header: "No", key: "no" },
        { header: "Invoice ID", key: "invoice_id" },
        { header: "Mobil", key: "car" },
        { header: "Tgl Kembali", key: "return_date" },
        { header: "Kondisi", key: "condition" },
        { header: "Denda", key: "penalty" },
      ];

      returns.forEach((ret, index) => {
        const matchedRental = rentals.find(
          (r) => String(r.id) === String(ret.rental_id),
        );

        worksheet.addRow({
          no: index + 1,
          invoice_id: matchedRental ? matchedRental.invoice_id : "-",
          car:
            matchedRental && matchedRental.Car ? matchedRental.Car.name : "-",
          return_date: ret.return_date
            ? new Date(ret.return_date).toLocaleDateString("id-ID")
            : "-",
          condition: ret.car_condition || "-",
          penalty: ret.penalty || 0,
        });
      });

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      res.setHeader(
        "Content-Disposition",
        "attachment; filename=laporan_returns.xlsx",
      );

      await workbook.xlsx.write(res);
      return res.end();
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },
};
