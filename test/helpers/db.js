const prisma = require('../../src/db');

async function resetDb() {
  const [{ name }] = await prisma.$queryRaw`SELECT current_database() AS name`;
  if (name !== 'cinema_test') {
    throw new Error('resetDb можна запускати лише на тестовій базі');
  }
  await prisma.$executeRaw`TRUNCATE ticket, payment, booking, screening, customer, movie, hall RESTART IDENTITY CASCADE`;
}

async function createFixtures() {
  const hall = await prisma.hall.create({
    data: { name: 'Тестовий зал', rows_count: 5, seats_per_row: 10 },
  });
  const movie = await prisma.movie.create({
    data: { title: 'Тестовий фільм', duration_min: 120 },
  });
  const customer = await prisma.customer.create({
    data: { full_name: 'Тест Тестович', email: 'test@example.com' },
  });
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const screening = await prisma.screening.create({
    data: { movie_id: movie.movie_id, hall_id: hall.hall_id, starts_at: tomorrow, price: 200 },
  });
  return { hall, movie, customer, screening };
}

module.exports = { prisma, resetDb, createFixtures };