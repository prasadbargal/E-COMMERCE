const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../../api/models/User'); // Corrected path

const createAdminUser = async () => {
  try {
    // Connect to the database
    await mongoose.connect('mongodb://localhost:27017/e_commerce_db', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 30000, // Increase timeout to 30 seconds
    });
    console.log('Connected to MongoDB successfully.');

    // Check if the admin user already exists
    const existingUser = await User.findOne({ email: 'prasadbargal11@gmail.com' });
    if (existingUser) {
      console.log('Admin user already exists.');
      return;
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash('admin123', 10); // Use a strong password

    // Create the admin user
    const adminUser = new User({
      username: 'admin',
      email: 'prasadbargal11@gmail.com',
      password: hashedPassword,
      role: 'admin',
    });

    await adminUser.save();
    console.log('Admin user created successfully.');

  } catch (error) {
    console.error('Error creating admin user:', error);
  } finally {
    mongoose.connection.close();
  }
};

createAdminUser();
