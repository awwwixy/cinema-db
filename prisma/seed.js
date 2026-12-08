const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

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

  console.log("Seed done");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
