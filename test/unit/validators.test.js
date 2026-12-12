const {
  validateSeats,
  validateFutureScreening,
  validatePaymentMethod,
  validatePagination,
} = require('../../src/validators');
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

describe('validateFutureScreening', () => {
  const now = new Date('2026-12-12T12:00:00Z');

  test('accepts a future screening', () => {
    expect(() => validateFutureScreening(new Date('2026-12-13T18:00:00Z'), now)).not.toThrow();
  });

  test('rejects a past screening', () => {
    expect(() => validateFutureScreening(new Date('2026-12-11T18:00:00Z'), now)).toThrow(ValidationError);
  });
});

describe('validatePaymentMethod', () => {
  test('accepts card and cash', () => {
    expect(() => validatePaymentMethod('card')).not.toThrow();
    expect(() => validatePaymentMethod('cash')).not.toThrow();
  });

  test('rejects an unknown method', () => {
    expect(() => validatePaymentMethod('bitcoin')).toThrow('Невідомий спосіб оплати');
  });
});

describe('validatePagination', () => {
  test('calculates skip and take', () => {
    expect(validatePagination(1, 10)).toEqual({ skip: 0, take: 10 });
    expect(validatePagination(3, 10)).toEqual({ skip: 20, take: 10 });
  });

  test('rejects page 0', () => {
    expect(() => validatePagination(0, 10)).toThrow(ValidationError);
  });

  test('rejects too large page size', () => {
    expect(() => validatePagination(1, 100)).toThrow('від 1 до 50');
  });
});