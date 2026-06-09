const passwordHash = require("password-hash");
const jwt = require("jsonwebtoken");
const { User } = require("../models");
const Validator = require("fastest-validator");
const v = new Validator();
const { response } = require("../helpers/response.formatter");
const { auth_secret } = require("../config/base.config");

module.exports = {
  login: async (req, res) => {
    try {
      const { username, password } = req.body;

      const schema = {
        username: { type: "string" },
        password: { type: "string" },
      };
      const validate = v.validate({ username: username, password: password }, schema);
      if (validate.length > 0) {
        return res.status(400).json(response(400, "error validasi", validate));
      }

      const user = await User.findOne({ where: { username: username } });
      if (!user) {
        return res.status(400).json(response(400, "User not found"));
      }

      const verified = passwordHash.verify(password, user.password);
      if (!verified) {
        return res.status(400).json(response(400, "Invalid password"));
      }

      // membuat token
      const token = jwt.sign(
        {
          userId: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
        },
        auth_secret,
        {
          expiresIn: "7d",
        },
      );

      const data = {
        data: {
          name: user.name,
          username: user.username,
          role: user.role,
        },
        token: token,
      };
      return res.status(200).json(response(200, "loggedin", data));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  register: async (req, res) => {
    try {
      const { username, email, password, name, role } = req.body;

      const schema = {
        username: { type: "string" },
        email: { type: "email" },
        password: { type: "string", min: 6 },
        name: { type: "string" },
        role: { type: "enum", values: ["admin", "customer"] },
      };
      const data = {
        username: username,
        email: email,
        password: password,
        name: name,
        role: role,
      };
      const validate = v.validate(data, schema);
      if (validate.length > 0) {
        return res.status(400).json(response(400, "error validasi", validate));
      }

      const userExists = await User.findOne({ where: { username: username } });
      if (userExists) {
        return res.status(400).json(response(400, "Username sudah terdaftar"));
      }

      const hashedPassword = passwordHash.generate(password);

      const newUser = await User.create({
        username: username,
        email: email,
        password: hashedPassword,
        name: name,
        role: role,
      });

      return res.status(201).json(
        response(201, "created", {
          id: newUser.id,
          username: newUser.username,
          email: newUser.email,
          name: newUser.name,
          role: newUser.role,
        }),
      );
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  getAllUsers: async (req, res) => {
    try {
      const users = await User.findAll({
        attributes: ["id", "username", "email", "name", "role", "createdAt"],
      });

      if (!users || users.length === 0) {
        return res.status(200).json(response(200, "Tidak ada user yang terdaftar", []));
      }

      return res.status(200).json(response(200, "Berhasil mengambil semua data user", users));
    } catch (error) {
      console.error("Error di getAllUsers:", error);
      return res.status(500).json(response(500, "Terjadi kesalahan server", error.message));
    }
  },

  getUserDetail: async (req, res) => {
    try {
      const { id } = req.params;
      const user = await User.findByPk(id, {
        attributes: ["id", "username", "email", "name", "role"],
      });

      if (!user) {
        return res.status(404).json(response(404, "User tidak ditemukan"));
      }

      return res.status(200).json(response(200, "Berhasil mengambil detail user", user));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  updateUser: async (req, res) => {
    try {
      const { id } = req.params;
      const { username, email, password, name, role } = req.body;

      // Schema validasi (Password opsional saat edit)
      const schema = {
        username: { type: "string", optional: true },
        email: { type: "email", optional: true },
        password: { type: "string", min: 6, optional: true },
        name: { type: "string", optional: true },
        role: { type: "enum", values: ["admin", "customer"], optional: true },
      };

      const validate = v.validate(req.body, schema);
      if (validate.length > 0) {
        return res.status(400).json(response(400, "error validasi", validate));
      }

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json(response(404, "User tidak ditemukan"));
      }

      let dataUpdate = { username, email, name, role };

      if (password && password.trim() !== "") {
        dataUpdate.password = passwordHash.generate(password);
      }

      await User.update(dataUpdate, { where: { id: id } });

      return res.status(200).json(response(200, "Data user berhasil diperbarui"));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },

  deleteUser: async (req, res) => {
    try {
      const { id } = req.params;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json(response(404, "User tidak ditemukan"));
      }

      await User.destroy({ where: { id: id } });

      return res.status(200).json(response(200, "User berhasil dihapus"));
    } catch (error) {
      return res.status(500).json(response(500, "server error", error.message));
    }
  },
};