
const express = require("express");
const Joi = require("joi");

const app = express();
app.use(express.json());

let posts = [];
let id = 1;

// Validation schema for posts
const postSchema = Joi.object({
    title: Joi.string().required(),
    content: Joi.string().required()
});

// Validation schema for comments
const commentSchema = Joi.object({
    text: Joi.string().required()
});

// Create a post
app.post("/posts", (req, res) => {
    const { error } = postSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            error: error.details[0].message
        });
    }

    const post = {
        id: id++,
        title: req.body.title,
        content: req.body.content,
        comments: []
    };

    posts.push(post);

    res.status(201).json(post);
});

// Get all posts
app.get("/posts", (req, res) => {
    res.status(200).json(posts);
});

// Add nested comment to a post
app.post("/posts/:id/comments", (req, res) => {
    const post = posts.find(p => p.id === Number(req.params.id));

    if (!post) {
        return res.status(404).json({
            message: "Post not found"
        });
    }

    const { error } = commentSchema.validate(req.body);

    if (error) {
        return res.status(400).json({
            error: error.details[0].message
        });
    }

    const comment = {
        id: post.comments.length + 1,
        text: req.body.text
    };

    post.comments.push(comment);

    res.status(201).json(comment);
});

// Start server
app.listen(3000, () => {
    console.log("Server running on port 3000");
});
