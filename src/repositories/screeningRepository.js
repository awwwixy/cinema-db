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

module.exports = { findById, countFutureByMovie };