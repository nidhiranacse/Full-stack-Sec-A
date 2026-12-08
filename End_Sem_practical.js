const express = require("express");
const mongoose = require("mongoose");

const app = express();
app.use(express.json());

// Connect to MongoDB
mongoose.connect("mongodb://127.0.0.1:27017/paginationDB")
    .then(() => console.log("MongoDB Connected"))
    .catch(err => console.log(err));

// User Schema
const User = mongoose.model("User", new mongoose.Schema({
    name: String,
    age: Number
}));

// Cursor-based pagination
app.get("/users", async (req, res) => {
    try {
        const {
            cursor,
            limit = 5,
            sort = "asc"
        } = req.query;

        const pageLimit = Math.min(
            Math.max(Number(limit) || 5, 1), 100
        );

        const order = sort === "desc" ? -1 : 1;

        const query = {};

        if (cursor) {
            if (!mongoose.Types.ObjectId.isValid(cursor)) {
                return res.status(400).json({
                    error: "Invalid cursor"
                });
            }

            query._id = order === 1
                ? { $gt: cursor }
                : { $lt: cursor };
        }

        const users = await User.find(query)
            .sort({ _id: order })
            .limit(pageLimit);

        res.json({
            data: users,
            nextCursor: users.length
                ? users[users.length - 1]._id
                : null
        });

    } catch (error) {
        res.status(500).json({
            error: "Server error"
        });
    }
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});