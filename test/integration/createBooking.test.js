const { prisma, resetDb, createFixtures } = require('../helpers/db');
const { createBooking } = require('../../src/services/bookingService');
const { SeatTakenError } = require('../../src/errors');

let fx;

beforeEach(async () => {
  await resetDb();
  fx = await createFixtures();
});

afterAll(() => prisma.$disconnect());

describe('createBooking', () => {
  test('creates a booking with tickets', async () => {
    const booking = await createBooking(fx.customer.customer_id, fx.screening.screening_id, [
      { row: 2, seat: 3 },
      { row: 2, seat: 4 },
    ]);

    expect(booking.booking_id).toBeDefined();
    expect(booking.status).toBe('pending');
    expect(booking.tickets).toHaveLength(2);
    expect(Number(booking.tickets[0].price)).toBe(200);
  });

  test('rolls back when a seat is already taken', async () => {
    await createBooking(fx.customer.customer_id, fx.screening.screening_id, [{ row: 1, seat: 1 }]);

    await expect(
      createBooking(fx.customer.customer_id, fx.screening.screening_id, [
        { row: 1, seat: 2 },
        { row: 1, seat: 1 },
      ]),
    ).rejects.toThrow(SeatTakenError);

    expect(await prisma.booking.count()).toBe(1);
    expect(await prisma.ticket.count()).toBe(1);
  });
});