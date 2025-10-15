const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/contactdb';

async function createAdminUser() {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    // Create a new admin user with fixed credentials
    const username = 'adminuser';
    const password = 'AdminUser123!';
    const existingUser = await User.findOne({ username: username.toLowerCase(), role: 'admin' });

    if (existingUser) {
      console.log(`Admin user '${username}' already exists. Updating password.`);
      existingUser.password = password; // Plain password, will be hashed by pre('save') hook
      await existingUser.save();
      console.log(`Password for '${username}' updated successfully.`);
    } else {
      const adminUser = new User({
        name: 'Super Admin',
        username: username.toLowerCase(),
        password: password, // Plain password, will be hashed by pre('save') hook
        role: 'admin',
        address: 'Admin Headquarters',
      });
      await adminUser.save();
      console.log(`Admin user '${username}' created successfully.`);
    }

    await mongoose.disconnect();

    console.log(`You can now log in with username: '${username}' and password: '${password}'`);
  } catch (error) {
    console.error('Error creating admin user:', error);
    process.exit(1);
  }
}

createAdminUser();
