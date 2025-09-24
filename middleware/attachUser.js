// middleware/attachUser.js
const User = require('../models/User');
const jwt = require('jsonwebtoken');

module.exports = async function attachUser(req, res, next) {
  try {
    // Prefer JWT from cookies
    if (req.cookies && req.cookies.token) {
      const decoded = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user) req.user = user;
    }

    // fallback to session (guest cart, etc.)
    if (!req.user && req.session && req.session.userId) {
      const user = await User.findById(req.session.userId);
      if (user) req.user = user;
    }
  } catch (err) {
    // ignore errors, just proceed without user
  }
  next();
};
