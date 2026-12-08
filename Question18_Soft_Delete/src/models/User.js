const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true
    },
    // Email is unique among active users.
    // A deleted user's email can be used again (see the partial index below).
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true
    },
    deletedAt: {
      type: Date,
      default: null
    }
  },
  {
    // Mongoose automatically manages createdAt and updatedAt.
    timestamps: true
  }
);

// Only active users must have a unique email.
// This is a MongoDB partial unique index.
userSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: { deletedAt: null }
  }
);

// By default, normal read queries show active users only.
// This also applies to findById(), because it uses findOne internally.
function hideDeletedRecords() {
  if (this.getOptions().skipSoftDeleteFilter) return;
  this.where({ deletedAt: null });
}

userSchema.pre("find", hideDeletedRecords);
userSchema.pre("findOne", hideDeletedRecords);
userSchema.pre("countDocuments", hideDeletedRecords);
userSchema.pre("exists", hideDeletedRecords);

// Keep deleted records out of aggregation results too.
userSchema.pre("aggregate", function () {
  this.pipeline().unshift({ $match: { deletedAt: null } });
});

// Soft delete: set deletedAt to the current date.
// The record stays in MongoDB and can be restored later.
userSchema.statics.softDeleteById = function (id) {
  return this.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: { deletedAt: new Date() } },
    { new: true }
  );
};

// Restore a previously deleted record.
userSchema.statics.restoreById = function (id) {
  return this.findOneAndUpdate(
    { _id: id, deletedAt: { $ne: null } },
    { $set: { deletedAt: null } },
    { new: true }
  );
};

// Special method: intentionally include deleted records.
userSchema.statics.findIncludingDeleted = function (filter = {}) {
  return this.find(filter).setOptions({ skipSoftDeleteFilter: true });
};

// Permanently remove a record. Use only when permanent deletion is intended.
userSchema.statics.hardDeleteById = function (id) {
  return this.deleteOne({ _id: id });
};

const User = mongoose.model("User", userSchema);

module.exports = User;
