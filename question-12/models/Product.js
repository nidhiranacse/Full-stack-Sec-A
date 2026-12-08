
import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    price: {
      type: Number,
      required: true,
      min: 0
    },

    status: {
      type: String,
      enum: ["active", "inactive", "discontinued"],
      default: "active"
    },

    category: {
      type: String,
      trim: true,
      default: "General"
    }
  },
  {
    timestamps: true
  }
);

// Indexes improve filtering and cursor-based retrieval.
productSchema.index({ createdAt: -1, _id: -1 });

productSchema.index({
  status: 1,
  createdAt: -1,
  _id: -1
});

const Product = mongoose.model("Product", productSchema);

export default Product;
