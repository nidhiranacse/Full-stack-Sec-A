const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");

const router = express.Router();

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// CREATE a user.
router.post("/", async (req, res, next) => {
  try {
    const user = await User.create({
      name: req.body.name,
      email: req.body.email
    });

    res.status(201).json({
      message: "User created successfully.",
      user
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An active user already uses this email." });
    }
    next(error);
  }
});

// READ all active users. Deleted users are automatically hidden.
router.get("/", async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ count: users.length, users });
  } catch (error) {
    next(error);
  }
});

// READ one active user.
router.get("/:id", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "Active user not found." });
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
});

// UPDATE an active user.
router.put("/:id", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const user = await User.findOneAndUpdate(
      { _id: req.params.id, deletedAt: null },
      { $set: { name: req.body.name, email: req.body.email } },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ message: "Active user not found." });
    }

    res.json({ message: "User updated successfully.", user });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An active user already uses this email." });
    }
    next(error);
  }
});

// SOFT DELETE: record is kept in the database.
router.delete("/:id", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const user = await User.softDeleteById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "Active user not found." });
    }

    res.json({
      message: "User soft-deleted. The record is still stored in MongoDB.",
      user
    });
  } catch (error) {
    next(error);
  }
});

// RESTORE a soft-deleted user.
router.patch("/:id/restore", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const user = await User.restoreById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "Deleted user not found." });
    }

    res.json({ message: "User restored successfully.", user });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Cannot restore: another active user already uses this email."
      });
    }
    next(error);
  }
});

// ADMIN EXAMPLE: list active and deleted users.
router.get("/admin/all/including-deleted", async (req, res, next) => {
  try {
    const users = await User.findIncludingDeleted({});
    res.json({ count: users.length, users });
  } catch (error) {
    next(error);
  }
});

// HARD DELETE: permanently remove the record.
router.delete("/:id/permanent", async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID." });
    }

    const result = await User.hardDeleteById(req.params.id);
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "User not found." });
    }

    res.json({ message: "User permanently deleted from MongoDB." });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
