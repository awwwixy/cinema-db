# Запити до бази даних

Усі запити виконуються з додатку через Prisma ORM. Значення (дати, id, пороги) передаються як параметри через шаблонні рядки `$queryRaw` або через методи Prisma, тому запити захищені від SQL-ін'єкцій.

## 1. Аналітичний запит: найприбутковіші фільми в кожному залі

**Бізнес-питання.** Які фільми приносять найбільшу виручку в кожному залі за останні 30 днів? Відповідь допомагає вирішити, які фільми частіше ставити в розклад і в які зали.

**Де в коді:** `src/repositories/reportRepository.js`, `src/services/reportService.js` (функція `topMoviesByHall`). Версія для запуску в psql: `sql/top_movies_by_hall.sql`.

**SQL-запит:**

```sql
WITH movie_hall_stats AS (
  SELECT
    h.name                          AS hall,
    m.title                         AS movie,
    COUNT(t.ticket_id)              AS tickets_sold,
    SUM(t.price)                    AS revenue,
    ROUND(AVG(t.price), 2)          AS avg_price,
    COUNT(DISTINCT s.screening_id)  AS screenings
  FROM ticket t
  JOIN booking b   ON b.booking_id = t.booking_id
  JOIN screening s ON s.screening_id = t.screening_id
  JOIN movie m     ON m.movie_id = s.movie_id
  JOIN hall h      ON h.hall_id = s.hall_id
  WHERE b.status = 'paid'
    AND s.starts_at >= now() - interval '30 days'
    AND s.starts_at < now()
  GROUP BY h.name, m.title
  HAVING SUM(t.price) >= 500
)
SELECT
  hall,
  movie,
  tickets_sold,
  revenue,
  avg_price,
  screenings,
  RANK() OVER (PARTITION BY hall ORDER BY revenue DESC) AS rank_in_hall
FROM movie_hall_stats
ORDER BY hall, rank_in_hall;
```

У коді період і поріг виручки передаються параметрами: `${from}`, `${to}`, `${minRevenue}`. `COUNT` і `RANK` перетворюються на `int` (`::int`), щоб Prisma повертала звичайні числа, а не `BigInt`.

**Пояснення:**
- **CTE** `movie_hall_stats` спершу рахує статистику для кожної пари «зал + фільм», а зовнішній запит ставить рейтинг на основі цього проміжного результату.
- **4 JOIN:** квиток → бронювання (статус оплати) → сеанс → фільм і зал.
- **WHERE** залишає лише оплачені квитки й сеанси за останні 30 днів, що вже відбулися.
- **GROUP BY** `h.name, m.title` об'єднує квитки в групи «зал + фільм».
- **Агрегатні функції:** `COUNT` — кількість проданих квитків, `SUM` — виручка, `AVG` — середня ціна квитка, `COUNT(DISTINCT ...)` — кількість різних сеансів.
- **HAVING** відкидає групи з виручкою менше 500 грн. На відміну від `WHERE`, він фільтрує вже згруповані рядки.
- **Віконна функція** `RANK() OVER (PARTITION BY hall ORDER BY revenue DESC)` нумерує фільми за виручкою окремо в кожному залі. На відміну від `GROUP BY`, вона не об'єднує рядки, а додає до кожного рядка його місце.
- Виручка рахується з `ticket.price`, а не з `payment.amount`: оплата одна на бронювання, і після `JOIN` з квитками вона повторилася б у кожному рядку, тож `SUM` дав би завищений результат.

**Запуск у psql:**

```bash
docker compose exec -T db psql -U cinema -d cinema -P pager=off < sql/top_movies_by_hall.sql
```

**Приклад виводу (демо-дані з `prisma/seed.js`):**

| hall | movie | tickets_sold | revenue | avg_price | screenings | rank_in_hall |
|---|---|---|---|---|---|---|
| VIP | Дюна: Частина друга | 3 | 1050.00 | 350.00 | 1 | 1 |
| Зал 1 | Дюна: Частина друга | 6 | 1200.00 | 200.00 | 1 | 1 |
| Зал 1 | Інтерстеллар | 3 | 600.00 | 200.00 | 1 | 2 |
| Зал 2 | Король Лев | 5 | 600.00 | 120.00 | 1 | 1 |

Пари з «Мавкою» (виручка 450 грн у Залі 1 і в Залі 2) відкинуто умовою `HAVING`.

**Тест:** `test/integration/report.test.js` перевіряє рейтинг усередині залу, врахування лише оплачених квитків, фільтр за періодом і роботу `HAVING`.