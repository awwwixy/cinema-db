# TicketFlix

Backend-додаток для продажу квитків у кінотеатрі: зали, фільми, сеанси, глядачі, бронювання, квитки та оплати.
Демонструє роботу застосунку з PostgreSQL через Prisma ORM: транзакції, блокування, видалення, аналітичні запити. Курсова робота з дисципліни «Бази даних».

**Виконала:** Слив'юк Вікторія, група ІМ-52

Опис схеми бази даних: [docs/schema.md](docs/schema.md)

## Технологічний стек

| Технологія | Версія |
|---|---|
| Node.js (JavaScript, CommonJS) | 24 |
| PostgreSQL | 16 |
| Prisma ORM | 6.19 |
| Docker Compose | v2 і новіші |
| Jest | 30 |

## Запуск

Потрібно: Docker Desktop.

1. Клонуйте репозиторій:
   ```bash
   git clone https://github.com/awwwixy/cinema-db.git
   cd cinema-db
   ```
2. Створіть файл зі змінними середовища:
   ```bash
   cp .env.example .env
   ```
3. Запустіть базу даних і додаток:
   ```bash
   docker compose up --build
   ```

Docker Compose запускає два контейнери:
- `db` — PostgreSQL 16 з volume для даних і healthcheck;
- `app` — застосунок. Він стартує лише після того, як healthcheck підтвердить готовність бази, застосовує міграції (`prisma migrate deploy`), заповнює базу демо-даними (`npm run seed`) і запускає демо-скрипт `src/demo.js`.

Демо-скрипт по черзі показує всі сценарії: розклад сеансів, створення бронювання і відкат транзакції при зайнятому місці, оплату з оптимістичним блокуванням (зокрема дві одночасні оплати), скасування бронювання з каскадним видаленням квитків, м'яке видалення фільму, квитки глядача й аналітичний звіт. Після демо контейнер `app` завершується з кодом 0, а база продовжує працювати.

Зупинити: `docker compose down`. Повністю видалити дані бази: `docker compose down -v`.

PostgreSQL доступний з комп'ютера на `localhost:5433`: порт 5433 обрано, щоб не конфліктувати з локальним PostgreSQL на 5432.

### Запуск без контейнера додатку

Для розробки можна запускати в Docker лише базу, а код — локально (потрібен Node.js 22+):

```bash
docker compose up -d db
npm install
npx prisma migrate deploy
npm run seed
npm run demo
```

Демо розраховане на свіжі демо-дані, тому перед кожним `npm run demo` запускайте `npm run seed`.

## Тести

Тести працюють з окремою базою `cinema_test`, яку створює скрипт `docker/init-test-db.sql` під час першого запуску контейнера PostgreSQL. Перед тестами Jest сам застосовує до неї міграції, а перед кожним інтеграційним тестом база очищується. Перед запуском потрібно встановити залежності (`npm install`) і запустити контейнер з базою (`docker compose up -d db`).

```bash
npm test                                          # усі тести
npx jest test/integration/createBooking.test.js   # один файл
npm run test:coverage                             # тести + звіт про покриття
```

| Тип | Папка | Що перевіряють |
|---|---|---|
| Модульні | `test/unit/` | валідатори, без бази даних |
| Інтеграційні | `test/integration/` | усі операції з БД: створення, оплата, скасування бронювання, архівація фільму, прості й аналітичний запити. Зокрема відкат транзакції при збої та одночасну оплату |

Покриття коду тестами — понад 98% рядків. Мінімальний поріг у налаштуваннях Jest — 70%.

## Структура проєкту

```text
cinema-db/
├── docker-compose.yml         # PostgreSQL і контейнер додатку
├── Dockerfile                 # образ додатку
├── .env.example               # шаблон змінних середовища
├── package.json               # залежності та npm-скрипти
├── docker/
│   └── init-test-db.sql       # створення тестової бази cinema_test
├── docs/
│   ├── schema.md              # схема БД, ER-діаграма, нормалізація
│   └── queries.md             # прості й аналітичний запити з поясненнями
├── sql/
│   └── top_movies_by_hall.sql # аналітичний запит для запуску в psql
├── prisma/
│   ├── schema.prisma          # моделі (таблиці) та індекси
│   ├── migrations/            # SQL-міграції: таблиці, CHECK-обмеження
│   └── seed.js                # демо-дані
├── src/
│   ├── db.js                  # одне спільне підключення PrismaClient
│   ├── errors.js              # власні класи помилок
│   ├── validators.js          # валідація вхідних даних
│   ├── demo.js                # демо-скрипт усіх сценаріїв
│   ├── repositories/          # доступ до даних: лише запити до БД
│   └── services/              # бізнес-логіка: валідація, транзакції
└── test/
    ├── global-setup.js        # міграції для тестової бази перед тестами
    ├── setup-env.js           # підміна адреси бази на тестову
    ├── helpers/db.js          # очищення бази та фікстури
    ├── integration/           # інтеграційні тести з реальною БД
    └── unit/                  # модульні тести без БД
```

Моделі сутностей описані в `prisma/schema.prisma`, тому окремої папки `src/models/` немає.

## Приклади використання

Бізнес-логіка доступна як функції сервісів у `src/services/`. Приклад сценарію «купити й оплатити квитки»:

```js
const { createBooking, payBooking } = require('./src/services/bookingService');

async function example() {
  const booking = await createBooking(1, 7, [
    { row: 3, seat: 5 },
    { row: 3, seat: 6 },
  ]);
  const paid = await payBooking(booking.booking_id, 'card');
  console.log(paid.status, paid.payment.amount);
}
```

| Функція | Файл | Що робить | Можливі помилки |
|---|---|---|---|
| `createBooking(customerId, screeningId, seats)` | `bookingService.js` | створює бронювання з квитками в одній транзакції | `ValidationError`, `NotFoundError`, `SeatTakenError` |
| `payBooking(bookingId, method)` | `bookingService.js` | оплата з оптимістичним блокуванням (`version`) | `ValidationError`, `NotFoundError`, `ConflictError` |
| `cancelBooking(bookingId)` | `bookingService.js` | жорстке видалення неоплаченого бронювання, квитки видаляються каскадно | `NotFoundError`, `ConflictError` |
| `listCustomerTickets(customerId, page, pageSize)` | `bookingService.js` | квитки глядача з пагінацією | `ValidationError` |
| `archiveMovie(movieId)` | `movieService.js` | м'яке видалення фільму (`deleted_at`) | `NotFoundError`, `ConflictError` |
| `listActiveMovies()` | `movieService.js` | фільми, що зараз у прокаті | — |
| `listSchedule(date, page, pageSize)` | `scheduleService.js` | розклад сеансів на дату з пагінацією | `ValidationError` |
| `topMoviesByHall({ days, minRevenue })` | `reportService.js` | рейтинг фільмів за виручкою в кожному залі | `ValidationError` |

Приклад виклику всіх сценаріїв — у `src/demo.js`. SQL-запити з поясненнями й прикладами виводу — у [docs/queries.md](docs/queries.md).