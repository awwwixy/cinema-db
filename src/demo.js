const prisma = require('./db');
const { listSchedule } = require('./services/scheduleService');
const { createBooking, payBooking, cancelBooking, listCustomerTickets } = require('./services/bookingService');
const { archiveMovie, listActiveMovies } = require('./services/movieService');
const { topMoviesByHall } = require('./services/reportService');

function title(text) {
  console.log(`\n=== ${text} ===`);
}

async function attempt(label, action) {
  try {
    const result = await action();
    console.log(`OK    ${label}`);
    return result;
  } catch (error) {
    console.log(`ERROR ${label}: ${error.name}: ${error.message}`);
    return null;
  }
}

async function main() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  title('Розклад на завтра (простий SELECT №1)');
  const schedule = await listSchedule(tomorrow);
  console.table(schedule);
  const screeningId = schedule[0].screening_id;

  title('Створення бронювання (транзакція)');
  const booking = await attempt('Олена купує місця 3-5 і 3-6', () =>
    createBooking(1, screeningId, [
      { row: 3, seat: 5 },
      { row: 3, seat: 6 },
    ]),
  );
  console.log(`  бронювання #${booking.booking_id}, квитків: ${booking.tickets.length}, статус: ${booking.status}`);

  await attempt('Дмитро купує 3-7 і вже зайняте 3-5', () =>
    createBooking(2, screeningId, [
      { row: 3, seat: 7 },
      { row: 3, seat: 5 },
    ]),
  );
  const sold = await prisma.ticket.count({
    where: { screening_id: screeningId, row_num: 3, seat_num: 7 },
  });
  console.log(`  місце 3-7 продано? ${sold > 0 ? 'так' : 'ні, транзакцію відкотили'}`);

  title('Оплата з оптимістичним блокуванням');
  const paid = await attempt(`Оплата бронювання #${booking.booking_id} карткою`, () =>
    payBooking(booking.booking_id, 'card'),
  );
  console.log(`  статус: ${paid.status}, версія: ${paid.version}, сума: ${paid.payment.amount}`);

  await attempt('Повторна оплата того самого бронювання', () =>
    payBooking(booking.booking_id, 'cash'),
  );

  const second = await createBooking(1, screeningId, [{ row: 4, seat: 1 }]);
  const results = await Promise.allSettled([
    payBooking(second.booking_id, 'card'),
    payBooking(second.booking_id, 'cash'),
  ]);
  console.log(`  дві одночасні оплати #${second.booking_id}: ${results.map((r) => r.status).join(', ')}`);

  title('Скасування бронювання (жорстке видалення, CASCADE)');
  const cancelled = await attempt('Скасування неоплаченого бронювання #16', () => cancelBooking(16));
  console.log(`  видалено бронювання #${cancelled.booking_id} разом із квитками: ${cancelled.tickets.length}`);
  await attempt(`Скасування оплаченого бронювання #${booking.booking_id}`, () =>
    cancelBooking(booking.booking_id),
  );

  title(`Зняття фільму з прокату (м'яке видалення)`);
  await attempt('Зняти «Дюну» з прокату', () => archiveMovie(1));
  const active = await listActiveMovies();
  console.log(`  фільми в прокаті: ${active.map((m) => m.title).join(', ')}`);

  title('Квитки глядачки Олени (простий SELECT №2)');
  console.table(await listCustomerTickets(1, 1, 5));

  title('Найприбутковіші фільми в кожному залі (аналітика)');
  console.table(await topMoviesByHall());
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());