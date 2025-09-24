const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/MenuItem');
const User = require('../models/User');
const Order = require('../models/Order'); // Order model

// Landing page
router.get('/', (req, res) => {
  res.render('user/index', { user: req.user });
});

// List all restaurants
router.get('/restaurants', async (req, res) => {
  const restaurants = await Restaurant.find();
  res.render('user/restaurants', { restaurants, user: req.user });
});

// Show menu items for a restaurant
router.get('/restaurant/:id', async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) return res.send('Restaurant not found');

  const menuItems = await MenuItem.find({ restaurant: req.params.id });
  res.render('user/menuItems', { restaurant, menuItems, user: req.user });
});

// Add item to cart
router.post('/cart/add', async (req, res) => {
  const { itemId, quantity } = req.body;

  if (!req.user) {
    if (!req.session.cart) req.session.cart = [];
    const existingIndex = req.session.cart.findIndex(c => c.itemId === itemId);
    if (existingIndex > -1) {
      req.session.cart[existingIndex].quantity += parseInt(quantity);
    } else {
      req.session.cart.push({ itemId, quantity: parseInt(quantity) });
    }
    return res.send('Item added to cart! <a href="/cart">Go to Cart</a>');
  }

  // Logged-in user
  const user = await User.findById(req.user._id);
  if (!user.cart) user.cart = [];

  const existingItemIndex = user.cart.findIndex(c => c.item.toString() === itemId);
  if (existingItemIndex > -1) {
    user.cart[existingItemIndex].quantity += parseInt(quantity);
  } else {
    user.cart.push({ item: itemId, quantity: parseInt(quantity) });
  }

  await user.save();
  return res.render('user/itemAdded', { user: req.user });

});

// Cart page
router.get('/cart', async (req, res) => {
  if (!req.user && !req.session.cart) {
    return res.send('Your cart is empty. <a href="/restaurants">Go to Restaurants</a>');
  }

  let cartItems = [];
  let totalPrice = 0;
  let offer = { description: '', discount: 0 };

  if (req.user) {
    const user = await User.findById(req.user._id).populate('cart.item');
    cartItems = user.cart || [];
    totalPrice = cartItems.reduce((sum, c) => sum + (c.item?.price || 0) * c.quantity, 0);
  } else {
    for (let c of req.session.cart) {
      const item = await MenuItem.findById(c.itemId);
      if (item) {
        cartItems.push({ item, quantity: c.quantity });
        totalPrice += item.price * c.quantity;
      }
    }
  }

  if (totalPrice >= 500) {
    offer = {
      description: '10% off on orders above ₹500',
      discount: totalPrice * 0.1
    };
  }

  const finalPrice = totalPrice - offer.discount;
  res.render('user/cart', { cart: cartItems, totalPrice, offer, finalPrice, user: req.user });
});

// Place order page
router.get('/place-order', authMiddleware, async (req, res) => {
  const user = await User.findById(req.user._id).populate('cart.item');
  const cartItems = user.cart || [];

  let totalPrice = 0;
  if (cartItems.length > 0) {
    totalPrice = cartItems.reduce((sum, c) => sum + (c.item?.price || 0) * c.quantity, 0);
  }

  res.render('user/placeOrder', { cartItems, totalPrice, user: req.user });
});

// Handle placing order
router.post('/place-order', authMiddleware, async (req, res) => {
  const { customerName, address, phone, paymentMethod } = req.body;
  const user = await User.findById(req.user._id).populate('cart.item');

  if (!user.cart || user.cart.length === 0) return res.send('Cart is empty');

  const subtotal = user.cart.reduce((sum, c) => sum + (c.item?.price || 0) * c.quantity, 0);
  const discount = subtotal >= 500 ? Math.floor(subtotal * 0.1) : 0;
  const total = subtotal - discount;

  const orderItems = user.cart.map(c => ({
    itemId: c.item._id,
    name: c.item.name,
    price: c.item.price,
    quantity: c.quantity
  }));

  const order = new Order({
    user: user._id,
    name: customerName,
    address,
    phone,
    paymentMethod,
    items: orderItems,
    subtotal,
    discount,
    total
  });

  await order.save();

  // Clear user's cart
  user.cart = [];
  await user.save();

  res.render('user/orderSuccess', { user: req.user });

});

router.get('/offers', (req, res) => {
  // Render the special offers page directly
  res.render('user/offers', { user: req.user });
});



module.exports = router;
