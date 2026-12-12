const { prisma, resetDb, createFixtures } = require('../helpers/db');
const { topMoviesByHall } = require('../../src/services/reportService');
const { ValidationError } = require('../../src/errors');

const DAY_MS = 24 * 60 * 60 * 1000;
let fx;

function daysAgo(days) {
  return new Date(Date.now() - days * DAY_MS);
}

function addScreening(movieId, hallId, startsAt, price) {
  return prisma.screening.create({
    data: { movie_id: movieId, hall_id: hallId, starts_at: startsAt, price },
  });
}

async function sell(screening, row, count, status = 'paid') {
  await prisma.booking.create({
    data: {
      customer_id: fx.customer.customer_id,
      status,
      tickets: {
        create: Array.from({ length: count }, (_, i) => ({
          screening_id: screening.screening_id,
          row_num: row,
          seat_num: i + 1,
          price: screening.price,
        })),
      },
    },
  });
}

beforeEach(async () => {
  await resetDb();
  fx = await createFixtures();
  const smallHall = await prisma.hall.create({
    data: { name: 'Малий зал', rows_count: 3, seats_per_row: 8 },
  });
  const movie2 = await prisma.movie.create({ data: { title: 'Другий фільм', duration_min: 100 } });

  const a = await addScreening(fx.movie.movie_id, fx.hall.hall_id, daysAgo(2), 200);
  const b = await addScreening(movie2.movie_id, fx.hall.hall_id, daysAgo(3), 100);
  const c = await addScreening(fx.movie.movie_id, smallHall.hall_id, daysAgo(2), 300);
  const d = await addScreening(movie2.movie_id, fx.hall.hall_id, daysAgo(60), 100);
  const e = await addScreening(movie2.movie_id, smallHall.hall_id, daysAgo(4), 100);

  await sell(a, 1, 3);
  await sell(a, 2, 2, 'pending');
  await sell(b, 1, 7);
  await sell(c, 1, 2);
  await sell(d, 1, 10);
  await sell(e, 1, 1);
});

afterAll(() => prisma.$disconnect());

describe('topMoviesByHall', () => {
  test('ranks movies by revenue inside each hall', async () => {
    const report = await topMoviesByHall();

    expect(
      report.map(({ hall, movie, revenue, rank_in_hall }) => ({ hall, movie, revenue, rank_in_hall })),
    ).toEqual([
      { hall: 'Малий зал', movie: 'Тестовий фільм', revenue: 600, rank_in_hall: 1 },
      { hall: 'Тестовий зал', movie: 'Другий фільм', revenue: 700, rank_in_hall: 1 },
      { hall: 'Тестовий зал', movie: 'Тестовий фільм', revenue: 600, rank_in_hall: 2 },
    ]);
  });

  test('counts only paid tickets', async () => {
    const report = await topMoviesByHall();
    const row = report.find((r) => r.hall === 'Тестовий зал' && r.movie === 'Тестовий фільм');

    expect(row.tickets_sold).toBe(3);
  });

  test('applies HAVING to small groups', async () => {
    const all = await topMoviesByHall({ minRevenue: 0 });

    expect(all).toHaveLength(4);
  });

  test('rejects an invalid period', async () => {
    await expect(topMoviesByHall({ days: 0 })).rejects.toThrow(ValidationError);
  });
});