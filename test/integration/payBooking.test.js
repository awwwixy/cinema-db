const { prisma, resetDb, createFixtures } = require('../helpers/db');
const { createBooking, payBooking } = require('../../src/services/bookingService');
const { ConflictError, NotFoundError, ValidationError } = require('../../src/errors');

let booking;

beforeEach(async () => {
  await resetDb();
  const fx = await createFixtures();
  booking = await createBooking(fx.customer.customer_id, fx.screening.screening_id, [
    { row: 1, seat: 1 },
    { row: 1, seat: 2 },
  ]);
});

afterAll(() => prisma.$disconnect());

describe('payBooking', () => {
  test('marks the booking as paid and creates a payment', async () => {
    const paid = await payBooking(booking.booking_id, 'card');

    expect(paid.status).toBe('paid');
    expect(paid.version).toBe(1);
    expect(Number(paid.payment.amount)).toBe(400);
    expect(paid.payment.method).toBe('card');
  });

  test('rejects a booking that is already paid', async () => {
    await payBooking(booking.booking_id, 'card');

    await expect(payBooking(booking.booking_id, 'cash')).rejects.toThrow(ConflictError);
    expect(await prisma.payment.count()).toBe(1);
  });

  test('rejects an unknown booking', async () => {
    await expect(payBooking(999, 'card')).rejects.toThrow(NotFoundError);
  });

  test('rejects an unknown payment method', async () => {
    await expect(payBooking(booking.booking_id, 'bitcoin')).rejects.toThrow(ValidationError);

    const fresh = await prisma.booking.findUnique({ where: { booking_id: booking.booking_id } });
    expect(fresh.status).toBe('pending');
  });
  
  test('allows only one of two simultaneous payments', async () => {
    const results = await Promise.allSettled([
      payBooking(booking.booking_id, 'card'),
      payBooking(booking.booking_id, 'cash'),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(ConflictError);
    expect(await prisma.payment.count()).toBe(1);
  });
});