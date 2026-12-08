ALTER TABLE hall
  ADD CONSTRAINT hall_rows_count_check CHECK (rows_count > 0),
  ADD CONSTRAINT hall_seats_per_row_check CHECK (seats_per_row > 0);

ALTER TABLE movie
  ADD CONSTRAINT movie_duration_min_check CHECK (duration_min > 0);

ALTER TABLE screening
  ADD CONSTRAINT screening_price_check CHECK (price > 0);