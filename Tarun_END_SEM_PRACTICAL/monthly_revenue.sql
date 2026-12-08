SELECT
    YEAR(o.order_date) AS year,
    MONTH(o.order_date) AS month,
    p.category,
    SUM(oi.quantity * oi.unit_price) AS monthly_revenue

FROM orders o

JOIN order_items oi
    ON o.order_id = oi.order_id

JOIN products p
    ON oi.product_id = p.product_id

WHERE o.status = 'Completed'

GROUP BY
    YEAR(o.order_date),
    MONTH(o.order_date),
    p.category

ORDER BY
    year, month, p.category;