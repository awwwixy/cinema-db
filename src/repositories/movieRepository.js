function findById(db, movieId) {
  return db.movie.findUnique({ where: { movie_id: movieId } });
}

function findActive(db) {
  return db.movie.findMany({
    where: { deleted_at: null },
    orderBy: { title: 'asc' },
  });
}

function archive(db, movieId) {
  return db.movie.update({
    where: { movie_id: movieId },
    data: { deleted_at: new Date() },
  });
}

module.exports = { findById, findActive, archive };