WITH movie_hall_stats AS (
  SELECT
    h.name                          AS hall,
    m.title                         AS movie,
    COUNT(t.ticket_id)              AS tickets_sold,
    SUM(t.price)                    AS revenue,
    ROUND(AVG(t.price), 2)          AS avg_price,
    COUNT(DISTINCT s.screening_id)  AS screenings
  FROM ticket t
  JOIN booking b   ON b.booking_id = t.booking_id
  JOIN screening s ON s.screening_id = t.screening_id
  JOIN movie m     ON m.movie_id = s.movie_id
  JOIN hall h      ON h.hall_id = s.hall_id
  WHERE b.status = 'paid'
    AND s.starts_at >= now() - interval '30 days'
    AND s.starts_at < now()
  GROUP BY h.name, m.title
  HAVING SUM(t.price) >= 500
)
SELECT
  hall,
  movie,
  tickets_sold,
  revenue,
  avg_price,
  screenings,
  RANK() OVER (PARTITION BY hall ORDER BY revenue DESC) AS rank_in_hall
FROM movie_hall_stats
ORDER BY hall, rank_in_hall;