// controllers/authController.js
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Helper: Generate JWT
function generateToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// 👉 GET Register page
exports.getRegister = (req, res) => {
  res.render('auth/register', { user: req.user });
};

// 👉 POST Register
exports.postRegister = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    let existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.send('⚠️ User already exists');
    }

    // 🔹 Do NOT hash here, pre('save') will handle it
    const newUser = new User({
      name,
      email,
      password,
      cart: [],
      role: role || 'user',
    });

    await newUser.save();

    const token = generateToken(newUser);
    res.cookie('token', token, { httpOnly: true });

    // Role-based redirect
    if (newUser.role === 'admin') {
      return res.redirect('/admin/dashboard');
    }

    res.redirect('/');
  } catch (err) {
    console.error(err);
    res.send('❌ Error registering user');
  }
};

// 👉 GET Login page
exports.getLogin = (req, res) => {
  res.render('auth/login', { user: req.user });
};

// 👉 POST Login
exports.postLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.send('⚠️ User not found');

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.send('⚠️ Invalid credentials');

    const token = generateToken(user);
    res.cookie('token', token, { httpOnly: true });

    // ✅ Role-based redirect
    if (user.role === 'admin') {
      return res.redirect('/admin/dashboard');
    }

    res.redirect('/');
  } catch (err) {
    console.error(err);
    res.send('❌ Error logging in');
  }
};

// 👉 GET Logout
exports.logout = (req, res) => {
  res.clearCookie('token');
  res.redirect('/');
};
