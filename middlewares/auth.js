const jwt = require('jsonwebtoken');
const { response } = require("../helpers/response.formatter");
const { auth_secret } = require('../config/base.config')

module.exports = {
    verifyToken: async (req, res, next) => {
        let token = req.header('Authorization')
        if (!token) {
            return res.status(401).json(response(401, 'Unauthorized'))
        }

        try {
            if(token.startsWith('Bearer')){
                token = token.slice(7, token.length).trimLeft();
            }
            const decoded = jwt.verify(token, auth_secret);
            req.userId = decoded.userId;
            req.role = decoded.role;
            // melanjutkan permintaan /req route
            next();
        } catch (error) {
            return res.status(401).json(response(401, 'Unauthorized'))
        }
    },

    verifyAdmin: (req, res, next) => {
        if (req.role === "admin") {
            next();
        } else {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }
    },

    verifyUser: (req, res, next) => {
        if (req.role === "user" || req.role === "customer") {
            next();
        } else {
            return res.status(403).json({
                success: false,
                message: "Access denied"
            });
        }
    }
}
