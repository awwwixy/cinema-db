ALTER TABLE booking
  ADD CONSTRAINT booking_status_check CHECK (status IN ('pending', 'paid'));

ALTER TABLE ticket
  ADD CONSTRAINT ticket_row_num_check CHECK (row_num > 0),
  ADD CONSTRAINT ticket_seat_num_check CHECK (seat_num > 0),
  ADD CONSTRAINT ticket_price_check CHECK (price > 0);

ALTER TABLE payment
  ADD CONSTRAINT payment_amount_check CHECK (amount > 0),
  ADD CONSTRAINT payment_method_check CHECK (method IN ('cash', 'card'));