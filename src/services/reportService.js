const prisma = require('../db');
const reportRepository = require('../repositories/reportRepository');
const { ValidationError } = require('../errors');

const DAY_MS = 24 * 60 * 60 * 1000;

async function topMoviesByHall({ days = 30, minRevenue = 500, now = new Date() } = {}) {
  if (!Number.isInteger(days) || days < 1) {
    throw new ValidationError('Період має бути цілим числом днів від 1');
  }
  const from = new Date(now.getTime() - days * DAY_MS);

  const rows = await reportRepository.topMoviesByHall(prisma, { from, to: now, minRevenue });
  return rows.map((row) => ({
    ...row,
    revenue: Number(row.revenue),
    avg_price: Number(row.avg_price),
  }));
}

module.exports = { topMoviesByHall };