import mongoose from "mongoose";
import dns from "dns";

// Fixes Windows DNS error: querySrv ECONNREFUSED
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.warn("MONGODB_URI not provided. Running in in-memory fallback mode.");
      return;
    }
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Database connection failed: ${error.message}`);
    console.warn("Continuing with in-memory store fallback.");
  }
};

export default connectDB;
