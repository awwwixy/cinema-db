const { prisma, resetDb, createFixtures } = require('../helpers/db');
const { createBooking, payBooking, cancelBooking } = require('../../src/services/bookingService');
const { ConflictError, NotFoundError } = require('../../src/errors');

let fx;
let booking;

beforeEach(async () => {
  await resetDb();
  fx = await createFixtures();
  booking = await createBooking(fx.customer.customer_id, fx.screening.screening_id, [
    { row: 3, seat: 1 },
    { row: 3, seat: 2 },
  ]);
});

afterAll(() => prisma.$disconnect());

describe('cancelBooking', () => {
  test('deletes a pending booking and its tickets (CASCADE)', async () => {
    await cancelBooking(booking.booking_id);

    expect(await prisma.booking.count()).toBe(0);
    expect(await prisma.ticket.count()).toBe(0);
  });

  test('frees the seats for a new booking', async () => {
    await cancelBooking(booking.booking_id);

    const again = await createBooking(fx.customer.customer_id, fx.screening.screening_id, [
      { row: 3, seat: 1 },
    ]);
    expect(again.tickets).toHaveLength(1);
  });

  test('does not delete a paid booking', async () => {
    await payBooking(booking.booking_id, 'card');

    await expect(cancelBooking(booking.booking_id)).rejects.toThrow(ConflictError);
    expect(await prisma.booking.count()).toBe(1);
    expect(await prisma.ticket.count()).toBe(2);
  });

  test('rejects an unknown booking', async () => {
    await expect(cancelBooking(999)).rejects.toThrow(NotFoundError);
  });

  test('database blocks deleting a booking with a payment (RESTRICT)', async () => {
    await payBooking(booking.booking_id, 'card');

    await expect(
      prisma.booking.delete({ where: { booking_id: booking.booking_id } }),
    ).rejects.toThrow();
  });
});