const { ValidationError } = require('./errors');

const PAYMENT_METHODS = ['cash', 'card'];
const MAX_PAGE_SIZE = 50; 

function validateSeats(seats, hall) {
  if (!Array.isArray(seats) || seats.length === 0) {
    throw new ValidationError('Оберіть хоча б одне місце');
  }

  const taken = new Set();
  for (const { row, seat } of seats) {
    if (!Number.isInteger(row) || !Number.isInteger(seat) || row < 1 || seat < 1) {
      throw new ValidationError('Ряд і місце мають бути додатними цілими числами');
    }
    if (row > hall.rows_count || seat > hall.seats_per_row) {
      throw new ValidationError(`Місця ${row}-${seat} немає в залі «${hall.name}»`);
    }
    const key = `${row}-${seat}`;
    if (taken.has(key)) {
      throw new ValidationError(`Місце ${key} вказано двічі`);
    }
    taken.add(key);
  }
}

function validateFutureScreening(startsAt, now = new Date()) {
  if (startsAt <= now) {
    throw new ValidationError('Сеанс уже почався або минув');
  }
}

function validatePaymentMethod(method) {
  if (!PAYMENT_METHODS.includes(method)) {
    throw new ValidationError(`Невідомий спосіб оплати: ${method}`);
  }
}

function validatePagination(page, pageSize) {
  if (!Number.isInteger(page) || page < 1) {
    throw new ValidationError('Номер сторінки має бути цілим числом від 1');
  }
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    throw new ValidationError(`Розмір сторінки має бути від 1 до ${MAX_PAGE_SIZE}`);
  }
  return { skip: (page - 1) * pageSize, take: pageSize };
}

module.exports = { validateSeats, validateFutureScreening, validatePaymentMethod, validatePagination };