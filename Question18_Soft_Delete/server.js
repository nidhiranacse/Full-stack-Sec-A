require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const userRoutes = require("./src/routes/userRoutes");

const app = express();

// Read JSON data sent by Postman or a frontend.
app.use(express.json());

// All user APIs are available under /api/users.
app.use("/api/users", userRoutes);

app.get("/", (req, res) => {
  res.json({ message: "Question 18 Soft Delete API is running." });
});

// A simple error handler keeps API errors readable.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Something went wrong.", error: err.message });
});

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;

async function startServer() {
  try {
    if (!MONGODB_URI) {
      throw new Error("MONGODB_URI is missing. Create a .env file first.");
    }

    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB.");

    app.listen(PORT, () => {
      console.log(`Server started at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Could not start the server:", error.message);
    process.exit(1);
  }
}

startServer();
