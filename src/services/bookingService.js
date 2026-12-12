const prisma = require("../db");
const screeningRepository = require("../repositories/screeningRepository");
const bookingRepository = require("../repositories/bookingRepository");
const paymentRepository = require("../repositories/paymentRepository");
const {
  validateSeats,
  validateFutureScreening,
  validatePaymentMethod,
  validatePagination, 
} = require("../validators");
const { NotFoundError, SeatTakenError, ConflictError } = require("../errors");

async function createBooking(customerId, screeningId, seats) {
  try {
    return await prisma.$transaction(async (tx) => {
      const screening = await screeningRepository.findById(tx, screeningId);
      if (!screening) {
        throw new NotFoundError(`Сеанс ${screeningId} не знайдено`);
      }
      validateFutureScreening(screening.starts_at);
      validateSeats(seats, screening.hall);

      const booking = await bookingRepository.create(tx, {
        customerId,
        screeningId,
        seats,
        price: screening.price,
      });
      return bookingRepository.findById(tx, booking.booking_id);
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new SeatTakenError("Одне з обраних місць уже зайняте");
    }
    if (error.code === "P2003") {
      throw new NotFoundError(`Глядача ${customerId} не знайдено`);
    }
    throw error;
  }
}

async function payBooking(bookingId, method) {
  validatePaymentMethod(method);

  return prisma.$transaction(async (tx) => {
    const booking = await bookingRepository.findById(tx, bookingId);
    if (!booking) {
      throw new NotFoundError(`Бронювання ${bookingId} не знайдено`);
    }
    if (booking.status !== "pending") {
      throw new ConflictError("Бронювання вже оплачене");
    }

    const result = await bookingRepository.markPaid(
      tx,
      bookingId,
      booking.version,
    );
    if (result.count === 0) {
      throw new ConflictError(
        "Бронювання щойно змінили. Оновіть дані й спробуйте ще раз",
      );
    }

    const amount = booking.tickets.reduce(
      (sum, ticket) => sum + Number(ticket.price),
      0,
    );
    await paymentRepository.create(tx, { bookingId, amount, method });

    return bookingRepository.findById(tx, bookingId);
  });
}

async function cancelBooking(bookingId) {
  return prisma.$transaction(async (tx) => {
    const booking = await bookingRepository.findById(tx, bookingId);
    if (!booking) {
      throw new NotFoundError(`Бронювання ${bookingId} не знайдено`);
    }
    if (booking.status !== 'pending') {
      throw new ConflictError('Оплачене бронювання не можна скасувати');
    }

    const result = await bookingRepository.removePending(tx, bookingId);
    if (result.count === 0) {
      throw new ConflictError('Бронювання щойно оплатили, скасувати не можна');
    }
    return booking;
  });
}

async function listCustomerTickets(customerId, page = 1, pageSize = 10) {
  const { skip, take } = validatePagination(page, pageSize);
  const rows = await bookingRepository.findTicketsByCustomer(prisma, customerId, { skip, take });
  return rows.map((row) => ({ ...row, price: Number(row.price) }));
}

module.exports = { createBooking, payBooking, cancelBooking, listCustomerTickets };
