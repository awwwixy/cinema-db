# Кінотеатр: курсова робота з баз даних

Backend-додаток для продажу квитків у кінотеатрі: зали, фільми, сеанси, глядачі, бронювання, квитки та оплати.
Демонструє роботу застосунку з PostgreSQL через Prisma ORM: транзакції, блокування, видалення, аналітичні запити.

**Виконала:** Слив'юк Вікторія, група ІМ-52

Опис схеми бази даних: [docs/schema.md](docs/schema.md)

## Технологічний стек

| Технологія | Версія |
|---|---|
| Node.js (JavaScript, CommonJS) | 24 |
| PostgreSQL | 16 |
| Prisma ORM | 6.19 |
| Docker Compose | v2 і новіші |

## Запуск

Потрібно: Node.js 20+, Docker Desktop.

1. Клонуйте репозиторій:
   ```bash
   git clone https://github.com/awwwixy/cinema-db.git
   cd cinema-db
   ```
2. Створіть файл зі змінними середовища:
   ```bash
   cp .env.example .env
   ```
3. Запустіть PostgreSQL у Docker:
   ```bash
   docker compose up -d
   ```
4. Встановіть залежності, застосуйте міграції та заповніть базу демо-даними:
   ```bash
   npm install
   npx prisma migrate deploy
   npm run seed
   ```

PostgreSQL доступний на `localhost:5433`: порт 5433 обрано, щоб не конфліктувати з локальним PostgreSQL на 5432.