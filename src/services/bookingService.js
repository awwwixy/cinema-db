const prisma = require('../db');
const screeningRepository = require('../repositories/screeningRepository');
const bookingRepository = require('../repositories/bookingRepository');
const { validateSeats, validateFutureScreening } = require('../validators');
const { NotFoundError, SeatTakenError } = require('../errors');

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
    if (error.code === 'P2002') {
      throw new SeatTakenError('Одне з обраних місць уже зайняте');
    }
    if (error.code === 'P2003') {
      throw new NotFoundError(`Глядача ${customerId} не знайдено`);
    }
    throw error;
  }
}

module.exports = { createBooking };