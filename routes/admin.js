const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const adminOnly = require('../middleware/adminOnly');
const adminController = require('../controllers/adminController');

router.get('/dashboard', authMiddleware, adminOnly, adminController.getDashboard);

router.get('/restaurant/new', authMiddleware, adminOnly, adminController.addRestaurantForm);
router.post('/restaurant/new', authMiddleware, adminOnly, adminController.addRestaurant);

router.get('/menu/new', authMiddleware, adminOnly, adminController.addMenuItemForm);
router.post('/menu/new', authMiddleware, adminOnly, adminController.addMenuItem);

module.exports = router;
