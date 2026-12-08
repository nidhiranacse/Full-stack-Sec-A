
USE SQL_Optimization;

SHOW INDEX FROM orders;
EXPLAIN
SELECT order_date, total_amount
FROM orders
WHERE customer_id = 105
  AND status = 'Completed'
  AND order_date >= '2025-05-15'
  AND order_date < '2025-05-16';
  SELECT order_date, total_amount
FROM orders
WHERE customer_id = 105
  AND status = 'Completed'
  AND order_date >= '2025-05-15'
  AND order_date < '2025-05-16';
  SELECT COUNT(*) AS total_records FROM orders;

SHOW INDEX FROM orders;