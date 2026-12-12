function create(db, { bookingId, amount, method }) {
  return db.payment.create({
    data: { booking_id: bookingId, amount, method },
  });
}

module.exports = { create };