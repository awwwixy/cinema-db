const prisma = require('../db');
const movieRepository = require('../repositories/movieRepository');
const screeningRepository = require('../repositories/screeningRepository');
const { NotFoundError, ConflictError } = require('../errors');

async function archiveMovie(movieId) {
  return prisma.$transaction(async (tx) => {
    const movie = await movieRepository.findById(tx, movieId);
    if (!movie || movie.deleted_at) {
      throw new NotFoundError(`Фільм ${movieId} не знайдено`);
    }

    const futureScreenings = await screeningRepository.countFutureByMovie(tx, movieId);
    if (futureScreenings > 0) {
      throw new ConflictError('Не можна зняти з прокату фільм із запланованими сеансами');
    }

    return movieRepository.archive(tx, movieId);
  });
}

function listActiveMovies() {
  return movieRepository.findActive(prisma);
}

module.exports = { archiveMovie, listActiveMovies };