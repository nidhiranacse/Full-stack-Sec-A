# Question 12 – Cursor-Based Pagination

## Student Details

| Field | Details |
|---|---|
| Name | Ishika Negi |
| Semester | 5th Semester |
| Class Roll Number | 22 |
| Subject | Full Stack Development |
| Question Number | 12 |

## Problem Statement

Implement cursor-based pagination with filtering and sorting on a large collection or table using Node.js, Express.js and MongoDB.

## Technologies Used

- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JavaScript
- Postman

## Project Description

This project implements cursor-based pagination for retrieving product records from MongoDB in smaller batches.

Instead of using traditional OFFSET-based pagination, it uses a cursor containing the `createdAt` timestamp and `_id` of the last retrieved product.

This approach helps retrieve records efficiently, particularly when working with large collections.

## Features

1. Cursor-based pagination.
2. Product filtering based on status.
3. Ascending and descending sorting.
4. Configurable page size with a maximum limit of 100.
5. Next-page cursor generation.
6. Invalid cursor validation.
7. MongoDB indexing for efficient queries.
8. REST API implementation using Express.js.

## Project Structure

```text
question-12/
├── config/
│   └── db.js
├── models/
│   └── Product.js
├── routes/
│   └── productRoutes.js
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
├── seed.js
└── README.md
```

## API Endpoints

### 1. Get Products

**GET** `/api/products`

Retrieves products with cursor-based pagination.

Example:

`GET /api/products?limit=10`

### 2. Filter Products

**GET** `/api/products?status=active&limit=10`

Retrieves only active products.

### 3. Get Next Page

**GET** `/api/products?limit=10&cursor=YOUR_CURSOR`

Retrieves the next set of products using the cursor returned by the previous request.

### 4. Ascending Sorting

**GET** `/api/products?sort=asc&limit=10`

Retrieves products from oldest to newest.

### 5. Descending Sorting

**GET** `/api/products?sort=desc&limit=10`

Retrieves products from newest to oldest.

## Sample API Response

```json
{
  "success": true,
  "data": [
    {
      "_id": "PRODUCT_ID",
      "name": "Product 1",
      "price": 110,
      "status": "active",
      "category": "Clothing"
    }
  ],
  "pagination": {
    "limit": 10,
    "hasNextPage": true,
    "nextCursor": "ENCODED_CURSOR",
    "sort": "desc"
  }
}
```

## How Cursor Pagination Works

1. The API retrieves the requested number of products.
2. It fetches one additional record to check whether another page exists.
3. It removes the extra record if present.
4. It generates a cursor using the last returned product's timestamp and ID.
5. The next request uses this cursor to retrieve the next set of records.

## Installation and Setup

1. Install dependencies:

   `npm install`

2. Configure MongoDB Atlas credentials in a `.env` file.

3. Insert sample products:

   `npm run seed`

4. Start the development server:

   `npm run dev`

5. Access the API:

   `http://localhost:5000/api/products`

## Conclusion

The project demonstrates cursor-based pagination with filtering and sorting using Node.js, Express.js and MongoDB. It provides an efficient way to retrieve records in smaller batches without relying on traditional OFFSET-based pagination.