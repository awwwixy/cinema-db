const { validateSeats } = require('../../src/validators');
const { ValidationError } = require('../../src/errors');

const hall = { name: 'Зал 1', rows_count: 8, seats_per_row: 12 };

describe('validateSeats', () => {
  test('accepts valid seats', () => {
    expect(() => validateSeats([{ row: 5, seat: 7 }, { row: 5, seat: 8 }], hall)).not.toThrow();
  });

  test('rejects an empty list', () => {
    expect(() => validateSeats([], hall)).toThrow(ValidationError);
  });

  test('rejects non-positive numbers', () => {
    expect(() => validateSeats([{ row: 0, seat: 3 }], hall)).toThrow(ValidationError);
  });

  test('rejects a seat outside the hall', () => {
    expect(() => validateSeats([{ row: 9, seat: 1 }], hall)).toThrow('немає в залі');
  });

  test('rejects duplicate seats', () => {
    expect(() => validateSeats([{ row: 1, seat: 1 }, { row: 1, seat: 1 }], hall)).toThrow('двічі');
  });
});