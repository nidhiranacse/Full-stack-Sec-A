
import dotenv from "dotenv";
import mongoose from "mongoose";
import Product from "./models/Product.js";
import connectDB from "./config/db.js";

dotenv.config();

const seedProducts = async () => {
  try {
    await connectDB();

    const products = [];

    for (let i = 1; i <= 50; i++) {
      products.push({
        name: `Product ${i}`,
        price: 100 + i * 10,
        status: i % 3 === 0 ? "inactive" : "active",
        category: i % 2 === 0 ? "Electronics" : "Clothing"
      });
    }

    await Product.insertMany(products);

    console.log("50 sample products inserted successfully");
  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedProducts();
