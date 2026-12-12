const prisma = require('../db');
const screeningRepository = require('../repositories/screeningRepository');
const { validatePagination } = require('../validators');
const { ValidationError } = require('../errors');

async function listSchedule(date, page = 1, pageSize = 10) {
  const from = new Date(date);
  if (Number.isNaN(from.getTime())) {
    throw new ValidationError('Невірна дата');
  }
  from.setHours(0, 0, 0, 0);
  const to = new Date(from);
  to.setDate(to.getDate() + 1);

  const { skip, take } = validatePagination(page, pageSize);
  const screenings = await screeningRepository.findByPeriod(prisma, { from, to, skip, take });

  return screenings.map((s) => ({
    screening_id: s.screening_id,
    title: s.movie.title,
    hall: s.hall.name,
    starts_at: s.starts_at,
    price: Number(s.price),
  }));
}

module.exports = { listSchedule };