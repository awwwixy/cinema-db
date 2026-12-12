function create(db, { customerId, screeningId, seats, price }) {
  return db.booking.create({
    data: {
      customer_id: customerId,
      tickets: {
        create: seats.map(({ row, seat }) => ({
          screening_id: screeningId,
          row_num: row,
          seat_num: seat,
          price,
        })),
      },
    },
  });
}

function findById(db, bookingId) {
  return db.booking.findUnique({
    where: { booking_id: bookingId },
    include: { tickets: true, payment: true },
  });
}

function markPaid(db, bookingId, version) {
  return db.booking.updateMany({
    where: { booking_id: bookingId, version, status: 'pending' },
    data: { status: 'paid', version: { increment: 1 } },
  });
}

function removePending(db, bookingId) {
  return db.booking.deleteMany({
    where: { booking_id: bookingId, status: 'pending' },
  });
}

module.exports = { create, findById, markPaid, removePending };