const express = require("express");
const app = express();

app.use(express.json());

// Adjust these two imports to match your project structure
const Post = require("./models/Post");
const authenticate = require("./middleware/authenticate");

// Reusable authorization middleware
const authorizePost = async (req, res, next) => {
    try {
        // Find the post using its ID
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({
                message: "Post not found"
            });
        }

        // Admin can edit any post
        if (req.user.role === "admin") {
            req.post = post;
            return next();
        }

        // Normal user can edit only their own post
        if (post.userId.toString() !== req.user.id) {
            return res.status(403).json({
                message: "Access denied"
            });
        }

        req.post = post;
        next();

    } catch (error) {
        res.status(500).json({
            message: "Server error"
        });
    }
};

// Protected route
app.put("/posts/:id", authenticate, authorizePost, (req, res) => {
    res.json({
        message: "Post updated successfully"
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

module.exports = { app, authorizePost };
