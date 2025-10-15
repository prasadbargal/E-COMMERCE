const request = require('supertest');
const app = require('../server'); // Ensure your express app is exported from server.js
const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');

let adminToken;

beforeAll(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/contactdb_test', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
  }

  // Create admin user if not exists
  let admin = await User.findOne({ username: 'admin', role: 'admin' });
  if (!admin) {
    admin = new User({
      name: 'Admin User',
      username: 'admin',
      password: 'Admin123',
      address: 'Admin Address',
      role: 'admin',
    });
    await admin.save();
  }

  // Login admin to get token
  const res = await request(app)
    .post('/api/auth/admin/login')
    .send({ username: 'admin', password: 'Admin123' });
  adminToken = res.body.token;
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Admin API Endpoints', () => {
  test('Admin login with valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/admin/login')
      .send({ username: 'admin', password: 'Admin123' });
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toHaveProperty('username', 'admin');
  });

  test('Create product with valid data', async () => {
    const productData = {
      name: 'Test Product',
      category: 'Men',
      price: 99.99,
      stock: 10,
      description: 'Test product description',
      imageUrl: 'http://example.com/image.jpg',
      brand: 'TestBrand',
      material: 'Cotton',
      shippingInfo: 'Ships in 3-5 days',
      returnPolicy: '30 days return',
      sizes: ['S', 'M', 'L'],
      colors: ['Red', 'Blue'],
      tags: ['test', 'product']
    };

    const res = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(productData);

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('product');
    expect(res.body.product).toHaveProperty('name', 'Test Product');
  });

  test('Get products list', async () => {
    const res = await request(app)
      .get('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('products');
    expect(Array.isArray(res.body.products)).toBe(true);
  });

  test('Access protected route without token should fail', async () => {
    const res = await request(app)
      .get('/api/admin/products');

    expect(res.statusCode).toBe(401);
  });
});
