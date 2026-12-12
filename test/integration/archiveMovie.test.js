const { prisma, resetDb, createFixtures } = require('../helpers/db');
const { archiveMovie, listActiveMovies } = require('../../src/services/movieService');
const { ConflictError, NotFoundError } = require('../../src/errors');

let fx;

beforeEach(async () => {
  await resetDb();
  fx = await createFixtures();
});

afterAll(() => prisma.$disconnect());

describe('archiveMovie', () => {
  test('soft-deletes a movie without future screenings', async () => {
    const oldMovie = await prisma.movie.create({ data: { title: 'Старий фільм', duration_min: 90 } });

    const archived = await archiveMovie(oldMovie.movie_id);

    expect(archived.deleted_at).toBeInstanceOf(Date);
    expect(await prisma.movie.count()).toBe(2);
  });

  test('hides archived movies from the active list', async () => {
    const oldMovie = await prisma.movie.create({ data: { title: 'Старий фільм', duration_min: 90 } });
    await archiveMovie(oldMovie.movie_id);

    const titles = (await listActiveMovies()).map((m) => m.title);
    expect(titles).toEqual(['Тестовий фільм']);
  });

  test('rejects a movie with future screenings', async () => {
    await expect(archiveMovie(fx.movie.movie_id)).rejects.toThrow(ConflictError);

    const movie = await prisma.movie.findUnique({ where: { movie_id: fx.movie.movie_id } });
    expect(movie.deleted_at).toBeNull();
  });

  test('rejects an already archived movie', async () => {
    const oldMovie = await prisma.movie.create({ data: { title: 'Старий фільм', duration_min: 90 } });
    await archiveMovie(oldMovie.movie_id);

    await expect(archiveMovie(oldMovie.movie_id)).rejects.toThrow(NotFoundError);
  });
});