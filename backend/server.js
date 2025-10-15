const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Order = require('./models/Order');
const Product = require('./models/Product');
const Address = require('./models/Address');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/contactdb', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

// Contact Schema
const contactSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  message: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
});

const Contact = mongoose.model('Contact', contactSchema);

// Validation middleware
const validateContact = [
  body('name').trim().isLength({ min: 1 }).withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('message').trim().isLength({ min: 1 }).withMessage('Message is required')
];

// POST /api/contact
app.post('/api/contact', validateContact, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, message } = req.body;

    const newContact = new Contact({
      name,
      email,
      message,
      timestamp: new Date()
    });

    await newContact.save();

    res.status(201).json({ message: 'Message sent successfully!' });
  } catch (error) {
    console.error('Error saving contact:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// JWT middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Access token missing' });

  jwt.verify(token, process.env.JWT_SECRET || 'secretkey', (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid token' });
    req.user = user;
    next();
  });
};

// Role-based access control middleware
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: Insufficient privileges' });
    }
    next();
  };
};

app.post('/api/auth/signup', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('address').trim().notEmpty().withMessage('Address is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, username, email, password, address } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(409).json({ message: 'Username already taken' });
    }

    const user = new User({ name, username, email, password, address });
    await user.save();

    const token = jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET || 'secretkey', { expiresIn: '1d' });

    res.status(201).json({ token, user: { id: user._id, name: user.name, username: user.username, email: user.email, address: user.address, role: user.role } });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET || 'secretkey', { expiresIn: '1d' });

    res.json({ token, user: { id: user._id, name: user.name, email: user.email, address: user.address, role: user.role } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/auth/admin/login - admin login
app.post('/api/auth/admin/login', [
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    let { username, password } = req.body;

    // Trim and convert username to lowercase to match schema lowercase option
    username = username.trim().toLowerCase();
    password = password.trim();

    console.log('Admin login attempt for username:', username);
    console.log('Input password length:', password.length);

    const user = await User.findOne({ username: username, role: 'admin' });
    console.log('User found:', user ? 'YES' : 'NO');
    if (user) {
      console.log('User details:', { id: user._id, username: user.username, role: user.role });
      console.log('Stored hashed password:', user.password);
    }

    if (!user) {
      console.log('No user found with username:', username, 'and role: admin');
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const isMatch = await user.comparePassword(password);
    console.log('Password match result:', isMatch);

    if (!isMatch) {
      console.log('Password comparison failed');
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    const token = jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET || 'secretkey', { expiresIn: '1d' });

    res.json({ token, user: { id: user._id, name: user.name, username: user.username, address: user.address, role: user.role } });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/auth/profile
app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/admin/overview - admin only
app.get('/api/admin/overview', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalOrders = await Order.countDocuments();
    const totalContacts = await Contact.countDocuments();

    // Get recent orders
    const recentOrders = await Order.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('totalAmount status createdAt userId');

    // Get recent contacts
    const recentContacts = await Contact.find()
      .sort({ timestamp: -1 })
      .limit(5)
      .select('name email message timestamp');

    res.json({
      totalUsers,
      totalOrders,
      totalContacts,
      recentOrders,
      recentContacts
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/admin/orders - admin only
app.get('/api/admin/orders', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .select('totalAmount status createdAt userId items shippingAddress');

    res.json({ orders });
  } catch (error) {
    console.error('Admin orders error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/admin/contacts - admin only
app.get('/api/admin/contacts', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const contacts = await Contact.find()
      .sort({ timestamp: -1 })
      .select('name email message timestamp');

    res.json({ contacts });
  } catch (error) {
    console.error('Admin contacts error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/admin/users - admin only
app.get('/api/admin/users', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    // Fetch users with order history and contact messages
    // Assuming Order and Contact models exist and have user references
    const users = await User.find().select('-password').lean();

    // For each user, fetch order count and contact messages count
    // This is a simplified example; in production, consider aggregation pipelines

    const usersWithDetails = await Promise.all(users.map(async (user) => {
      const orderCount = await Order.countDocuments({ userId: user._id });
      const contactCount = await Contact.countDocuments({ email: user.email });
      return {
        ...user,
        orderCount,
        contactCount
      };
    }));

    res.json({ users: usersWithDetails });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/admin/analytics - admin only
app.get('/api/admin/analytics', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { timeRange } = req.query;
    let dateFilter = {};
    if (timeRange) {
      const now = new Date();
      let days;
      switch (timeRange) {
        case '7d': days = 7; break;
        case '30d': days = 30; break;
        case '90d': days = 90; break;
        case '1y': days = 365; break;
        default: days = 30;
      }
      dateFilter = { createdAt: { $gte: new Date(now.getTime() - days * 24 * 60 * 60 * 1000) } };
    }

    // Total users
    const totalUsers = await User.countDocuments();

    // Total orders and revenue
    const orderAgg = await Order.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' }
        }
      }
    ]);
    const totalOrders = orderAgg[0]?.totalOrders || 0;
    const totalRevenue = orderAgg[0]?.totalRevenue || 0;

    // Popular products
    const popularProductsAgg = await Order.aggregate([
      { $match: dateFilter },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          totalQuantity: { $sum: '$items.quantity' },
          totalSales: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
        }
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'products',
          let: { productId: { $toObjectId: '$_id' } },
          pipeline: [
            { $match: { $expr: { $eq: ['$_id', '$$productId'] } } },
            { $project: { name: 1 } }
          ],
          as: 'product'
        }
      },
      { $unwind: '$product' },
      { $project: { name: '$product.name', sales: '$totalSales' } }
    ]);

    // Category sales
    const categorySalesAgg = await Order.aggregate([
      { $match: dateFilter },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          let: { productId: { $toObjectId: '$items.productId' } },
          pipeline: [
            { $match: { $expr: { $eq: ['$_id', '$$productId'] } } },
            { $project: { category: 1 } }
          ],
          as: 'product'
        }
      },
      { $unwind: '$product' },
      {
        $group: {
          _id: '$product.category',
          totalSales: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
        }
      },
      { $project: { name: '$_id', value: '$totalSales' } }
    ]);

    // Sales trend
    const salesTrendAgg = await Order.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          sales: { $sum: '$totalAmount' },
          orders: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } },
      { $project: { date: '$_id', sales: 1, orders: 1, _id: 0 } }
    ]);

    // User growth
    const userGrowthAgg = await User.aggregate([
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m', date: '$createdAt' }
          },
          newUsers: { $sum: 1 }
        }
      },
      { $sort: { '_id': 1 } },
      {
        $group: {
          _id: null,
          data: {
            $push: {
              month: '$_id',
              newUsers: '$newUsers'
            }
          },
          totalUsers: { $sum: '$newUsers' }
        }
      },
      {
        $project: {
          data: {
            $map: {
              input: '$data',
              as: 'item',
              in: {
                month: '$$item.month',
                newUsers: '$$item.newUsers',
                totalUsers: '$totalUsers'
              }
            }
          }
        }
      },
      { $unwind: '$data' },
      { $replaceRoot: { newRoot: '$data' } }
    ]);

    // Average order value
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Growth calculations
    let prevDateFilter = {};
    if (timeRange) {
      const now = new Date();
      let days;
      switch (timeRange) {
        case '7d': days = 7; break;
        case '30d': days = 30; break;
        case '90d': days = 90; break;
        case '1y': days = 365; break;
        default: days = 30;
      }
      const endPrev = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
      const startPrev = new Date(endPrev.getTime() - days * 24 * 60 * 60 * 1000);
      prevDateFilter = { createdAt: { $gte: startPrev, $lt: endPrev } };
    }

    const prevOrderAgg = await Order.aggregate([
      { $match: prevDateFilter },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' }
        }
      }
    ]);
    const prevTotalOrders = prevOrderAgg[0]?.totalOrders || 0;
    const prevTotalRevenue = prevOrderAgg[0]?.totalRevenue || 0;
    const prevAverageOrderValue = prevTotalOrders > 0 ? prevTotalRevenue / prevTotalOrders : 0;

    const revenueGrowth = prevTotalRevenue > 0 ? ((totalRevenue - prevTotalRevenue) / prevTotalRevenue * 100).toFixed(2) : 0;
    const orderGrowth = prevTotalOrders > 0 ? ((totalOrders - prevTotalOrders) / prevTotalOrders * 100).toFixed(2) : 0;
    const aovGrowth = prevAverageOrderValue > 0 ? ((averageOrderValue - prevAverageOrderValue) / prevAverageOrderValue * 100).toFixed(2) : 0;

    res.json({
      totalUsers,
      totalOrders,
      totalRevenue,
      popularProducts: popularProductsAgg,
      categorySales: categorySalesAgg,
      salesTrend: salesTrendAgg,
      userGrowth: userGrowthAgg,
      productPerformance: popularProductsAgg,
      averageOrderValue,
      revenueGrowth,
      orderGrowth,
      aovGrowth
    });
  } catch (error) {
    console.error('Admin analytics error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/orders - place an order
app.post('/api/orders', authenticateToken, [
  body('items').isArray({ min: 1 }).withMessage('Items must be a non-empty array'),
  body('items.*.productId').notEmpty().withMessage('Product ID is required'),
  body('items.*.name').notEmpty().withMessage('Product name is required'),
  body('items.*.price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('totalAmount').isFloat({ min: 0 }).withMessage('Total amount must be a positive number'),
  body('shippingAddress.street').notEmpty().withMessage('Street is required'),
  body('shippingAddress.city').notEmpty().withMessage('City is required'),
  body('shippingAddress.state').notEmpty().withMessage('State is required'),
  body('shippingAddress.zipCode').notEmpty().withMessage('Zip code is required'),
  body('paymentMethod').notEmpty().withMessage('Payment method is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { items, totalAmount, shippingAddress, paymentMethod } = req.body;
    const userId = req.user.id;

    const order = new Order({
      userId,
      items,
      totalAmount,
      shippingAddress,
      paymentMethod,
      status: 'pending'
    });

    await order.save();

    res.status(201).json({ message: 'Order placed successfully', order });
  } catch (error) {
    console.error('Place order error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/orders/user - get user's orders
app.get('/api/orders/user', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const orders = await Order.find({ userId }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (error) {
    console.error('Get user orders error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// PATCH /api/admin/orders/:orderId/status - update order status
app.patch('/api/admin/orders/:orderId/status', authenticateToken, authorizeRoles('admin'), [
  body('status').isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled']).withMessage('Invalid status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { orderId } = req.params;
    const { status } = req.body;

    const order = await Order.findByIdAndUpdate(orderId, { status }, { new: true });
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({ message: 'Order status updated successfully', order });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/admin/products - admin only
app.post('/api/admin/products', authenticateToken, authorizeRoles('admin'), [
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('category').isIn(['Men', 'Women', 'Kids']).withMessage('Invalid category'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('imageUrl').trim().notEmpty().withMessage('Image URL is required'),
  body('brand').trim().notEmpty().withMessage('Brand is required'),
  body('material').trim().notEmpty().withMessage('Material is required'),
  body('shippingInfo').trim().notEmpty().withMessage('Shipping info is required'),
  body('returnPolicy').trim().notEmpty().withMessage('Return policy is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const productData = {
      ...req.body,
      sizes: Array.isArray(req.body.sizes) ? req.body.sizes : (req.body.sizes ? req.body.sizes.split(',').map(s => s.trim()) : []),
      colors: Array.isArray(req.body.colors) ? req.body.colors : (req.body.colors ? req.body.colors.split(',').map(c => c.trim()) : []),
      tags: Array.isArray(req.body.tags) ? req.body.tags : (req.body.tags ? req.body.tags.split(',').map(t => t.trim()) : []),
      visibility: req.body.visibility !== undefined ? req.body.visibility : true
    };

    const product = new Product(productData);
    await product.save();

    res.status(201).json({ message: 'Product created successfully', product });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/admin/products - admin only
app.get('/api/admin/products', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json({ products });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// PUT /api/admin/products/:id - admin only
app.put('/api/admin/products/:id', authenticateToken, authorizeRoles('admin'), [
  body('name').optional().trim().notEmpty().withMessage('Product name cannot be empty'),
  body('category').optional().isIn(['Men', 'Women', 'Kids']).withMessage('Invalid category'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('imageUrl').optional().trim().notEmpty().withMessage('Image URL cannot be empty'),
  body('brand').optional().trim().notEmpty().withMessage('Brand cannot be empty'),
  body('material').optional().trim().notEmpty().withMessage('Material cannot be empty'),
  body('shippingInfo').optional().trim().notEmpty().withMessage('Shipping info cannot be empty'),
  body('returnPolicy').optional().trim().notEmpty().withMessage('Return policy cannot be empty')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const updateData = req.body;

    // Handle arrays
    if (updateData.sizes) {
      updateData.sizes = Array.isArray(updateData.sizes) ? updateData.sizes : updateData.sizes.split(',').map(s => s.trim());
    }
    if (updateData.colors) {
      updateData.colors = Array.isArray(updateData.colors) ? updateData.colors : updateData.colors.split(',').map(c => c.trim());
    }
    if (updateData.tags) {
      updateData.tags = Array.isArray(updateData.tags) ? updateData.tags : updateData.tags.split(',').map(t => t.trim());
    }

    const product = await Product.findByIdAndUpdate(id, updateData, { new: true });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ message: 'Product updated successfully', product });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// DELETE /api/admin/products/:id - admin only
app.delete('/api/admin/products/:id', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/products - public, with category filter and visibility=true
app.get('/api/products', async (req, res) => {
  try {
    const { category } = req.query;
    const filter = { visibility: true };

    if (category) {
      filter.category = category;
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json({ products });
  } catch (error) {
    console.error('Get public products error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

// Address API endpoints

// GET /api/addresses - get logged-in user's addresses document
app.get('/api/addresses', authenticateToken, async (req, res) => {
  try {
    const addressDoc = await Address.findOne({ userId: req.user.id });
    if (!addressDoc) {
      return res.json({ addresses: [] });
    }
    res.json({ addresses: addressDoc.addresses });
  } catch (error) {
    console.error('Get addresses error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/addresses - add new address to user's addresses array
app.post('/api/addresses', authenticateToken, async (req, res) => {
  try {
    const { name, address, city, state, zipCode, phoneNumber } = req.body;
    if (!name || !address || !city || !state || !zipCode || !phoneNumber) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    let addressDoc = await Address.findOne({ userId: req.user.id });
    if (!addressDoc) {
      addressDoc = new Address({
        userId: req.user.id,
        email: req.user.email,
        username: req.user.name,
        addresses: []
      });
    }
    addressDoc.addresses.push({ name, address, city, state, zipCode, phoneNumber });
    await addressDoc.save();
    res.status(201).json({ message: 'Address added successfully', address: addressDoc.addresses[addressDoc.addresses.length - 1] });
  } catch (error) {
    console.error('Add address error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// PUT /api/addresses/:addressId - update address inside addresses array
app.put('/api/addresses/:addressId', authenticateToken, async (req, res) => {
  try {
    const { addressId } = req.params;
    const { name, address, city, state, zipCode, phoneNumber } = req.body;
    const addressDoc = await Address.findOne({ userId: req.user.id });
    if (!addressDoc) {
      return res.status(404).json({ message: 'Address document not found' });
    }
    const addressToUpdate = addressDoc.addresses.id(addressId);
    if (!addressToUpdate) {
      return res.status(404).json({ message: 'Address not found' });
    }
    addressToUpdate.name = name;
    addressToUpdate.address = address;
    addressToUpdate.city = city;
    addressToUpdate.state = state;
    addressToUpdate.zipCode = zipCode;
    addressToUpdate.phoneNumber = phoneNumber;
    await addressDoc.save();
    res.json({ message: 'Address updated successfully', address: addressToUpdate });
  } catch (error) {
    console.error('Update address error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// DELETE /api/addresses/:addressId - delete address from addresses array
app.delete('/api/addresses/:addressId', authenticateToken, async (req, res) => {
  try {
    const { addressId } = req.params;
    const addressDoc = await Address.findOne({ userId: req.user.id });
    if (!addressDoc) {
      return res.status(404).json({ message: 'Address document not found' });
    }
    const addressToDelete = addressDoc.addresses.id(addressId);
    if (!addressToDelete) {
      return res.status(404).json({ message: 'Address not found' });
    }
    addressToDelete.remove();
    await addressDoc.save();
    res.json({ message: 'Address deleted successfully' });
  } catch (error) {
    console.error('Delete address error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/admin/addresses - admin only, get all addresses
app.get('/api/admin/addresses', authenticateToken, authorizeRoles('admin'), async (req, res) => {
  try {
    const addresses = await Address.find().populate('userId', 'name email').sort({ createdAt: -1 });
    res.json({ addresses });
  } catch (error) {
    console.error('Admin get addresses error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = app;
