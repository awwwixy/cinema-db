const prisma = require('./db');
const { listSchedule } = require('./services/scheduleService');

function title(text) {
  console.log(`\n=== ${text} ===`);
}

async function main() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  title('Розклад на завтра (простий SELECT №1)');
  const schedule = await listSchedule(tomorrow);
  console.table(schedule);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());