const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      dbName: 'ai-doubt-solver',
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    // On Vercel the next request tries again instead of stopping the function
    if (process.env.VERCEL) throw error;
    process.exit(1);
  }
};

module.exports = connectDB;
