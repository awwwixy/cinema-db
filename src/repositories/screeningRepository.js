function findById(db, screeningId) {
  return db.screening.findUnique({
    where: { screening_id: screeningId },
    include: { hall: true },
  });
}

module.exports = { findById };