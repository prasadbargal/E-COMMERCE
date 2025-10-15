const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/contactdb';

async function createAndVerifyAdminUser() {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');

    const username = 'superadmin';
    const password = 'SuperAdmin123!';

    let user = await User.findOne({ username: username.toLowerCase(), role: 'admin' });

    if (user) {
      console.log(`Admin user '${username}' already exists. Updating password.`);
      const hashedPassword = await bcrypt.hash(password, 10);
      user.password = hashedPassword;
      await user.save();
      console.log(`Password for '${username}' updated successfully.`);
    } else {
      const hashedPassword = await bcrypt.hash(password, 10);
      user = new User({
        name: 'Super Admin',
        username: username.toLowerCase(),
        password: hashedPassword,
        role: 'admin',
        address: 'Admin Headquarters',
      });
      await user.save();
      console.log(`Admin user '${username}' created successfully.`);
    }

    // Verify user saved correctly
    const savedUser = await User.findOne({ username: username.toLowerCase(), role: 'admin' });
    if (savedUser) {
      console.log('Verified user in database:', {
        username: savedUser.username,
        role: savedUser.role,
        address: savedUser.address,
      });
    } else {
      console.error('Failed to verify user in database.');
    }

    await mongoose.disconnect();

    console.log(`You can now log in with username: '${username}' and password: '${password}'`);
  } catch (error) {
    console.error('Error creating or verifying admin user:', error);
    process.exit(1);
  }
}

createAndVerifyAdminUser();
