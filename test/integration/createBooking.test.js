const { prisma, resetDb, createFixtures } = require('../helpers/db');
const { createBooking } = require('../../src/services/bookingService');
const { SeatTakenError, NotFoundError, ValidationError } = require('../../src/errors');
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

  test('rejects an unknown customer', async () => {
    await expect(
      createBooking(999, fx.screening.screening_id, [{ row: 1, seat: 1 }]),
    ).rejects.toThrow(NotFoundError);

    expect(await prisma.booking.count()).toBe(0);
  });

  test('rejects an unknown screening', async () => {
    await expect(
      createBooking(fx.customer.customer_id, 999, [{ row: 1, seat: 1 }]),
    ).rejects.toThrow(NotFoundError);
  });

  test('rejects a past screening', async () => {
    const past = await prisma.screening.create({
      data: {
        movie_id: fx.movie.movie_id,
        hall_id: fx.hall.hall_id,
        starts_at: new Date(Date.now() - 24 * 60 * 60 * 1000),
        price: 200,
      },
    });

    await expect(
      createBooking(fx.customer.customer_id, past.screening_id, [{ row: 1, seat: 1 }]),
    ).rejects.toThrow(ValidationError);
  });

  test('rejects a seat outside the hall', async () => {
    await expect(
      createBooking(fx.customer.customer_id, fx.screening.screening_id, [{ row: 6, seat: 1 }]),
    ).rejects.toThrow(ValidationError);

    expect(await prisma.ticket.count()).toBe(0);
  });
});
