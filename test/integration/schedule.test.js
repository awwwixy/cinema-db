const { prisma, resetDb, createFixtures } = require('../helpers/db');
const { listSchedule } = require('../../src/services/scheduleService');
const { ValidationError } = require('../../src/errors');

let day;

function at(hour) {
  const date = new Date(day);
  date.setHours(hour);
  return date;
}

beforeEach(async () => {
  await resetDb();
  const fx = await createFixtures();

  day = new Date();
  day.setDate(day.getDate() + 3);
  day.setHours(0, 0, 0, 0);

  const archived = await prisma.movie.create({
    data: { title: 'Знятий фільм', duration_min: 90, deleted_at: new Date() },
  });
  const base = { movie_id: fx.movie.movie_id, hall_id: fx.hall.hall_id, price: 150 };

  await prisma.screening.createMany({
    data: [
      { ...base, starts_at: at(18) },
      { ...base, starts_at: at(10) },
      { ...base, starts_at: at(14) },
      { ...base, movie_id: archived.movie_id, starts_at: at(21) },
    ],
  });
});

afterAll(() => prisma.$disconnect());

describe('listSchedule', () => {
  test('returns screenings of the day sorted by time', async () => {
    const schedule = await listSchedule(day);

    expect(schedule.map((s) => s.starts_at.getHours())).toEqual([10, 14, 18]);
  });

  test('hides screenings of archived movies', async () => {
    const schedule = await listSchedule(day);

    expect(schedule.map((s) => s.title)).not.toContain('Знятий фільм');
  });

  test('paginates results', async () => {
    const page2 = await listSchedule(day, 2, 2);

    expect(page2).toHaveLength(1);
    expect(page2[0].starts_at.getHours()).toBe(18);
  });

  test('rejects an invalid date', async () => {
    await expect(listSchedule('not a date')).rejects.toThrow(ValidationError);
  });
});