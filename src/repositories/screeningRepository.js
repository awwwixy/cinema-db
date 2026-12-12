function findById(db, screeningId) {
  return db.screening.findUnique({
    where: { screening_id: screeningId },
    include: { hall: true },
  });
}

function countFutureByMovie(db, movieId) {
  return db.screening.count({
    where: { movie_id: movieId, starts_at: { gt: new Date() } },
  });
}

function findByPeriod(db, { from, to, skip, take }) {
  return db.screening.findMany({
    where: {
      starts_at: { gte: from, lt: to },
      movie: { deleted_at: null },
    },
    include: { movie: true, hall: true },
    orderBy: { starts_at: 'asc' },
    skip,
    take,
  });
}

module.exports = { findById, countFutureByMovie, findByPeriod };