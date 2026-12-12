class AppError extends Error {
  constructor(message) {
    super(message);
    this.name = this.constructor.name;
  }
}

class ValidationError extends AppError {}
class NotFoundError extends AppError {}
class SeatTakenError extends AppError {}
class ConflictError extends AppError {}

module.exports = { ValidationError, NotFoundError, SeatTakenError, ConflictError };