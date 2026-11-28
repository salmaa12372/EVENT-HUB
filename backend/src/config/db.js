const mongoose = require('mongoose');

// Retries so the API survives starting before MongoDB is ready.
async function connectDB(retries = 10) {
  for (let i = 1; i <= retries; i++) {
    try {
      await mongoose.connect(process.env.MONGO_URI);
      console.log('MongoDB connected');
      return;
    } catch (err) {
      console.log(`MongoDB connection failed (${i}/${retries}): ${err.message}`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  process.exit(1);
}
module.exports = connectDB;
