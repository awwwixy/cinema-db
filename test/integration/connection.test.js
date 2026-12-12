const prisma = require('../../src/db');

afterAll(() => prisma.$disconnect());

test('tests use the cinema_test database', async () => {
  const rows = await prisma.$queryRaw`SELECT current_database() AS name`;
  expect(rows[0].name).toBe('cinema_test');
});

test('test database has tables', async () => {
  const count = await prisma.movie.count();
  expect(typeof count).toBe('number');
});