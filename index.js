
const mongoose = require("mongoose");

// Connect to MongoDB
mongoose.connect("mongodb://127.0.0.1:27017/softdeleteDB")
.then(async () => {
    console.log("MongoDB Connected!");

    // Create Schema
    const userSchema = new mongoose.Schema({
        name: String,
        email: String,
        created_at: { type: Date, default: Date.now },
        updated_at: { type: Date, default: Date.now },
        deleted_at: { type: Date, default: null }
    });

    const User = mongoose.model("User", userSchema);

    // Insert a user
    const user = await User.create({
        name: "Divya",
        email: "divya@gmail.com"
    });

    console.log("User Created:", user);

    // Soft Delete
    await User.findByIdAndUpdate(user._id, {
        deleted_at: new Date()
    });

    console.log("User Soft Deleted!");

    // Show active users only
    const activeUsers = await User.find({
        deleted_at: null
    });

    console.log("Active Users:", activeUsers);

    await mongoose.disconnect();
})
.catch(error => console.log(error));
