const { ValidationError } = require('./errors');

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

module.exports = { validateSeats };