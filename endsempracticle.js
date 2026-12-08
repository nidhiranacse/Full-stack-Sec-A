const express = require('express');
const { Pool } = require('pg');

const app = express();
app.use(express.json());
const pool = new Pool({ connectionString: 'postgresql://user:pass@localhost:5432/booking_db' });

app.post('/book-seat', async (req, res) => {
  const { seatId, userId } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Lock the seat row until this transaction commits or rolls back
    const { rows } = await client.query('SELECT status FROM seats WHERE id = $1 FOR UPDATE', [seatId]);

    if (!rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Seat not found' });
    }
    if (rows[0].status !== 'AVAILABLE') {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Seat already booked' });
    }

    await client.query(
      'UPDATE seats SET status = $1, booked_by = $2, booked_at = NOW() WHERE id = $3',
      ['BOOKED', userId, seatId]
    );

    await client.query('COMMIT');
    res.status(200).json({ message: 'Seat booked', seatId, userId });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

app.listen(3000);