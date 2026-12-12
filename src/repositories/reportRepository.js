function topMoviesByHall(db, { from, to, minRevenue }) {
  return db.$queryRaw`
    WITH movie_hall_stats AS (
      SELECT
        h.name                              AS hall,
        m.title                             AS movie,
        COUNT(t.ticket_id)::int             AS tickets_sold,
        SUM(t.price)                        AS revenue,
        ROUND(AVG(t.price), 2)              AS avg_price,
        COUNT(DISTINCT s.screening_id)::int AS screenings
      FROM ticket t
      JOIN booking b   ON b.booking_id = t.booking_id
      JOIN screening s ON s.screening_id = t.screening_id
      JOIN movie m     ON m.movie_id = s.movie_id
      JOIN hall h      ON h.hall_id = s.hall_id
      WHERE b.status = 'paid'
        AND s.starts_at >= ${from}
        AND s.starts_at < ${to}
      GROUP BY h.name, m.title
      HAVING SUM(t.price) >= ${minRevenue}
    )
    SELECT hall, movie, tickets_sold, revenue, avg_price, screenings,
           RANK() OVER (PARTITION BY hall ORDER BY revenue DESC)::int AS rank_in_hall
    FROM movie_hall_stats
    ORDER BY hall, rank_in_hall
  `;
}

module.exports = { topMoviesByHall };