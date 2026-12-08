const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

function day(offset, hour) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function addBooking(customerId, screeningId, seats, method) {
  const screening = await prisma.screening.findUnique({
    where: { screening_id: screeningId },
  });
  const price = Number(screening.price);

  await prisma.booking.create({
    data: {
      customer_id: customerId,
      status: method ? "paid" : "pending",
      tickets: {
        create: seats.map(([row, seat]) => ({
          screening_id: screeningId,
          row_num: row,
          seat_num: seat,
          price,
        })),
      },
      payment: method
        ? { create: { amount: price * seats.length, method } }
        : undefined,
    },
  });
}

async function main() {
  await prisma.$executeRaw`TRUNCATE ticket, payment, booking, screening, customer, movie, hall RESTART IDENTITY CASCADE`;

  await prisma.hall.createMany({
    data: [
      { name: "Зал 1", rows_count: 8, seats_per_row: 12 },
      { name: "Зал 2", rows_count: 6, seats_per_row: 10 },
      { name: "VIP", rows_count: 4, seats_per_row: 6 },
    ],
  });

  await prisma.movie.createMany({
    data: [
      { title: "Дюна: Частина друга", duration_min: 166 },
      { title: "Мавка. Лісова пісня", duration_min: 99 },
      { title: "Інтерстеллар", duration_min: 169 },
      { title: "Король Лев", duration_min: 88 },
      {
        title: "Тіні забутих предків",
        duration_min: 97,
        deleted_at: new Date("2026-11-30"),
      },
    ],
  });

  await prisma.screening.createMany({
    data: [
      { movie_id: 1, hall_id: 1, starts_at: day(-6, 19), price: 200 },
      { movie_id: 2, hall_id: 2, starts_at: day(-6, 17), price: 150 },
      { movie_id: 3, hall_id: 1, starts_at: day(-5, 20), price: 200 },
      { movie_id: 1, hall_id: 3, starts_at: day(-5, 21), price: 350 },
      { movie_id: 4, hall_id: 2, starts_at: day(-4, 12), price: 120 },
      { movie_id: 2, hall_id: 1, starts_at: day(-3, 15), price: 150 },
      { movie_id: 1, hall_id: 1, starts_at: day(1, 19), price: 220 },
      { movie_id: 3, hall_id: 3, starts_at: day(1, 21), price: 380 },
      { movie_id: 2, hall_id: 2, starts_at: day(2, 13), price: 150 },
      { movie_id: 4, hall_id: 1, starts_at: day(2, 11), price: 120 },
    ],
  });

  await prisma.customer.createMany({
    data: [
      { full_name: "Олена Коваль", email: "olena@gmail.com" },
      { full_name: "Дмитро Шевченко", email: "dmytro@gmail.com" },
      { full_name: "Ірина Бондар", email: "iryna@ukr.net" },
      { full_name: "Максим Ткаченко", email: "maks@gmail.com" },
      { full_name: "Анна Савчук", email: "anna.s@gmail.com" },
      { full_name: "Софія Литвин", email: "sofia@gmail.com" },
    ],
  });

  await addBooking(1, 1, [[5, 7], [5, 8]], "card");

  await addBooking(2, 1, [[6, 5], [6, 6], [6, 7]], 'card');
  await addBooking(3, 1, [[3, 4]], 'cash');
  await addBooking(4, 2, [[2, 3], [2, 4]], 'cash');
  await addBooking(5, 2, [[4, 5]], 'card');
  await addBooking(1, 3, [[7, 1], [7, 2]], 'card');
  await addBooking(6, 3, [[4, 6]], 'card');
  await addBooking(2, 4, [[1, 1], [1, 2]], 'card');
  await addBooking(3, 4, [[2, 3]], 'card');
  await addBooking(4, 5, [[3, 1], [3, 2], [3, 3], [3, 4]], 'cash');
  await addBooking(5, 5, [[5, 5]], 'cash');
  await addBooking(6, 6, [[6, 6], [6, 7]], 'card');
  await addBooking(1, 6, [[8, 1]], 'card');
  await addBooking(5, 9, [[3, 3]], 'card');
  await addBooking(2, 7, [[5, 5], [5, 6]]);
  await addBooking(3, 8, [[2, 2]]);

  console.log("Seed done");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
