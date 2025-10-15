const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/contactdb';

async function listAdminUsers() {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    const admins = await User.find({ role: 'admin' }).select('username name address createdAt').lean();

    if (admins.length === 0) {
      console.log('No admin users found in the database.');
    } else {
      console.log('Admin users in the database:');
      admins.forEach(admin => {
        console.log(`- Username: ${admin.username}, Name: ${admin.name}, Address: ${admin.address}, CreatedAt: ${admin.createdAt}`);
      });
    }

    await mongoose.disconnect();
  } catch (error) {
    console.error('Error listing admin users:', error);
    process.exit(1);
  }
}

listAdminUsers();
