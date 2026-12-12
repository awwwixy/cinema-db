const { prisma, resetDb, createFixtures } = require('../helpers/db');
const { createBooking, listCustomerTickets } = require('../../src/services/bookingService');

let fx;

beforeEach(async () => {
  await resetDb();
  fx = await createFixtures();
  const other = await prisma.customer.create({
    data: { full_name: 'Інший глядач', email: 'other@example.com' },
  });

  await createBooking(fx.customer.customer_id, fx.screening.screening_id, [
    { row: 1, seat: 1 },
    { row: 1, seat: 2 },
  ]);
  await createBooking(fx.customer.customer_id, fx.screening.screening_id, [{ row: 2, seat: 5 }]);
  await createBooking(other.customer_id, fx.screening.screening_id, [{ row: 4, seat: 4 }]);
});

afterAll(() => prisma.$disconnect());

describe('listCustomerTickets', () => {
  test('returns only tickets of the customer', async () => {
    const tickets = await listCustomerTickets(fx.customer.customer_id);

    expect(tickets).toHaveLength(3);
    expect(tickets.every((t) => t.row_num !== 4)).toBe(true);
  });

  test('puts the newest booking first', async () => {
    const tickets = await listCustomerTickets(fx.customer.customer_id);

    expect(tickets[0].row_num).toBe(2);
    expect(tickets[0].seat_num).toBe(5);
  });

  test('paginates results', async () => {
    const page2 = await listCustomerTickets(fx.customer.customer_id, 2, 2);

    expect(page2).toHaveLength(1);
  });

  test('returns an empty list for a customer without bookings', async () => {
    const tickets = await listCustomerTickets(999);

    expect(tickets).toEqual([]);
  });
});