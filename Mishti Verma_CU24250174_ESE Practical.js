/*
Created SQL Databases:

CREATE TABLE seats (
    id SERIAL PRIMARY KEY,
    seat_number VARCHAR(20),
    status VARCHAR(20) DEFAULT 'AVAILABLE'
);

CREATE TABLE bookings (
    id SERIAL PRIMARY KEY,
    seat_id INT REFERENCES seats(id),
    user_id INT,
    booking_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
*/

const express = require("express");
const { Pool } = require("pg");

const app = express();
app.use(express.json());

const pool = new Pool({
    user: "postgres",
    host: "localhost",
    database: "booking_db",
    password: "password",
    port: 5432
});

app.post("/book-seat", async (req, res) => {

    const { seatId, userId } = req.body;

    const client = await pool.connect();

    try {
        // Start transaction
        await client.query("BEGIN");

        // Lock the selected seat
        const result = await client.query(
            `SELECT * FROM seats
             WHERE id = $1
             FOR UPDATE`,
            [seatId]
        );

        // Check whether seat exists
        if (result.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Seat not found"
            });
        }

        // Check seat availability
        if (result.rows[0].status !== "AVAILABLE") {
            await client.query("ROLLBACK");

            return res.status(409).json({
                message: "Seat already booked"
            });
        }

        // Update seat status
        await client.query(
            `UPDATE seats
             SET status = 'BOOKED'
             WHERE id = $1`,
            [seatId]
        );

        // Insert booking record
        await client.query(
            `INSERT INTO bookings (seat_id, user_id)
             VALUES ($1, $2)`,
            [seatId, userId]
        );

        // Commit transaction
        await client.query("COMMIT");

        return res.status(200).json({
            message: "Seat booked successfully"
        });

    } catch (error) {

        await client.query("ROLLBACK");

        return res.status(500).json({
            message: "Booking failed",
            error: error.message
        });

    } finally {
        client.release();
    }
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});