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

function findTicketsByCustomer(db, customerId, { skip, take }) {
  return db.$queryRaw`
    SELECT b.booking_id, b.status, b.created_at, t.screening_id, t.row_num, t.seat_num, t.price
    FROM booking b
    JOIN ticket t ON t.booking_id = b.booking_id
    WHERE b.customer_id = ${customerId}
    ORDER BY b.created_at DESC, b.booking_id DESC, t.row_num, t.seat_num
    LIMIT ${take} OFFSET ${skip}
  `;
}

module.exports = { create, findById, markPaid, removePending, findTicketsByCustomer };