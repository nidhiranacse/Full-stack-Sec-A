
import express from "express";
import mongoose from "mongoose";
import Product from "../models/Product.js";

const router = express.Router();

const encodeCursor = (product, sort, status) => {
  const cursorData = {
    createdAt: product.createdAt.toISOString(),
    id: product._id.toString(),
    sort,
    status: status || null
  };

  return Buffer.from(JSON.stringify(cursorData))
    .toString("base64url");
};

const decodeCursor = (cursor) => {
  try {
    if (
      typeof cursor !== "string" ||
      cursor.length > 512 ||
      !/^[A-Za-z0-9_-]+$/.test(cursor)
    ) {
      throw new Error("Invalid cursor format");
    }

    const decoded = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8")
    );

    const createdAt = new Date(decoded.createdAt);

    if (
      !decoded.createdAt ||
      Number.isNaN(createdAt.getTime()) ||
      !mongoose.isValidObjectId(decoded.id) ||
      !["asc", "desc"].includes(decoded.sort)
    ) {
      throw new Error("Invalid cursor data");
    }

    return {
      createdAt,
      id: new mongoose.Types.ObjectId(decoded.id),
      sort: decoded.sort
    };
  } catch {
    throw new Error("Invalid or malformed cursor");
  }
};

// GET /api/products
router.get("/", async (req, res) => {
  try {
    // Validate pagination limit
    const requestedLimit = Number(req.query.limit ?? 10);

    if (
      !Number.isInteger(requestedLimit) ||
      requestedLimit < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Limit must be a positive integer"
      });
    }

    const limit = Math.min(requestedLimit, 100);

    // Filtering
    const { status, cursor } = req.query;

    const filter = {};

    if (status) {
      const allowedStatuses = [
        "active",
        "inactive",
        "discontinued"
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product status"
        });
      }

      filter.status = status;
    }

    // Sorting
    const sort = req.query.sort || "desc";

    if (!["asc", "desc"].includes(sort)) {
      return res.status(400).json({
        success: false,
        message: "Sort must be either asc or desc"
      });
    }

    const direction = sort === "asc" ? 1 : -1;

    // Cursor-based pagination
    if (cursor) {
      const decoded = decodeCursor(cursor);

      if (decoded.sort !== sort) {
        return res.status(400).json({
          success: false,
          message: "Cursor sort order does not match request"
        });
      }

      const operator = sort === "desc" ? "$lt" : "$gt";

      filter.$or = [
        {
          createdAt: {
            [operator]: decoded.createdAt
          }
        },
        {
          createdAt: decoded.createdAt,
          _id: {
            [operator]: decoded.id
          }
        }
      ];
    }

    // Fetch one extra document to detect the next page
    const products = await Product.find(filter)
      .sort({
        createdAt: direction,
        _id: direction
      })
      .limit(limit + 1)
      .lean();

    const hasNextPage = products.length > limit;

    if (hasNextPage) {
      products.pop();
    }

    // Generate next cursor
    let nextCursor = null;

    if (hasNextPage && products.length > 0) {
      const lastProduct = products[products.length - 1];

      nextCursor = encodeCursor(lastProduct, sort);
    }

    return res.status(200).json({
      success: true,
      data: products,
      pagination: {
        limit,
        hasNextPage,
        nextCursor,
        sort
      }
    });

  } catch (error) {
    if (error.message === "Invalid or malformed cursor") {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    console.error("Product pagination error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong"
    });
  }
});

export default router;
