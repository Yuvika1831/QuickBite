const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/MenuItem');

exports.getDashboard = (req, res) => {
  res.render('admin/dashboard', { user: req.user });
};

exports.addRestaurantForm = (req, res) => {
  res.render('admin/addRestaurant');
};

exports.addRestaurant = async (req, res) => {
  try {
    const { name, image, cuisines, rating, deliveryTime, location } = req.body;
    await Restaurant.create({
      name,
      image,
      cuisines: cuisines.split(',').map(c => c.trim()),
      rating,
      deliveryTime,
      location
    });
    res.redirect('/admin/dashboard');
  } catch (err) {
    res.status(500).send('Error adding restaurant');
  }
};

exports.addMenuItemForm = async (req, res) => {
  const restaurants = await Restaurant.find();
  res.render('admin/addMenuItem', { restaurants });
};

exports.addMenuItem = async (req, res) => {
  try {
    const { restaurant, name, price, description, image } = req.body;
    await MenuItem.create({ restaurant, name, price, description, image });
    res.redirect('/admin/dashboard');
  } catch (err) {
    res.status(500).send('Error adding menu item');
  }
};
