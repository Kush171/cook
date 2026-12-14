# Деплой: Neon Postgres + Vercel (регистрация по почте)

Цель: регистрация/вход по почте и паролю через **Neon Postgres** в проде на **Vercel**.
JSON-файл (`data/app-store.json`) остаётся только для локального предпросмотра.

## 0. Что уже сделано в коде

- Бэкенд-слой настроен: `usePostgres()` выбирает Postgres при наличии `DATABASE_URL`
  (иначе — локальный JSON-файл). Схема читается из `src/db/schema.ts`, миграция
  сгенерирована в `drizzle/0000_init.sql`.
- Регистрация: `POST /api/auth/register` (Имя + Фамилия + email + пароль) →
  `createUser()` → таблица `users` (unique по `email`).
- Вход: `POST /api/auth/login` → `findUserByEmail()` → `verifyPassword()` (scrypt) →
  httpOnly-cookie сессии. Постранично проверяется через `getServerUser()`.
- Простой путь: **регистрация работает на Postgres сразу после схемы + env-переменных**.

## 1. Neon Postgres

1. Зайдите в [neon.tech](https://neon.tech) и создайте проект
   (например, `prostaya-pishcha`). Регион — рядом с пользователями (например, FRA/EU-Central).
2. В проекте: **Dashboard → Connect** → скопируйте **pooled** строку подключения
   (в имени хоста обычно есть `-pooler`). Обязательно с `?sslmode=require`:
   ```
   postgresql://<user>:<password>@ep-xxxx-pooler.region.aws.neon.tech/neondb?sslmode=require&pgbouncer=true
   ```
3. Локальный `.env` (не коммитить):
   ```
   DATABASE_URL=postgresql://...?sslmode=require&pgbouncer=true
   SESSION_SECRET=<openssl rand -hex 32>
   ```
4. Примените схему:
   ```bash
   npm ci
   npm run db:migrate      # drizzle-kit migrate; таблицы создадутся в Neon
   ```
   (только для первого запуска; дальше — `npm run db:push` при изменении схемы).
5. Проверьте, что таблицы на месте (Neon → Dashboard → SQL Editor):
   `\dt` должен показать 13 таблиц, включая `users`.

## 2. Vercel

1. Запушить проект на GitHub/GitLab/Bitbucket.
2. Vercel → **Add New… → Project** → выбрать репозиторий.
3. Framework: **Next.js** (определяется автоматически).
4. Environment Variables (Production и Preview):
   - `DATABASE_URL` — pooled-строка Neon из шага 1.
   - `SESSION_SECRET` — сгенерируйте один раз: `openssl rand -hex 32`.
   (Google-вход на втором этапе — см. `.env.example`.)
5. Deploy.
6. Smoke-тест продакшена:
   - `/register` → создать тестовый аккаунт → должен получить сессию
     (`Set-Cookie: pp_session=...`) и перейти в `/settings`.
   - `/login` → войти с тем же email/паролем → сессию получить.
   - Neon → SQL Editor → `select email, name, created_at from users;`.

## 3. Проверка потока (ядро для регистрации по почте)

```
POST /api/auth/register {firstName,lastName,email,password}
  → normalizeEmail + валидация (Имя/Фамилия ≥ 2 символов, валидный email, пароль ≥ 8)
  → findUserByEmail (409, если занято)
  → createUser (pg/users.ts) → INSERT users
  → createSessionToken → Set-Cookie pp_session
  → { ok: true, user }

POST /api/auth/login {email,password}
  → findUserByEmail + verifyPassword (scrypt, timingSafeEqual)
  → createSessionToken → Set-Cookie pp_session
```

## 4. Что НЕ сделано в этом этапе

- Google-вход — следующий шаг (этап 2): `GOOGLE_CLIENT_ID` /
  `NEXT_PUBLIC_GOOGLE_CLIENT_ID` + серверная проверка ID-токена.
- Авто-миграция при деплое (`postbuild`) — задумано намеренно отключено, чтобы
  Vercel не падал при недоступном DB в билде. Если хотите авто-применение:
  добавьте в `package.json`: `"postbuild": "drizzle-kit migrate"`.

## 5. Rollback / проблемы

- `DATABASE_URL` не задан → приложение использует локальный JSON-файл (dev-режим).
  В проде это нежелательно — проверьте env в Vercel.
- Ошибка `SESSION_SECRET` в проде → уходите в Vercel → Settings → Environment Variables.
- Neon 4xx/таймауты в Vercel: проверьте, что строка pooled (`-pooler` + `pgbouncer=true`)
  и `?sslmode=require`.
- Локальная проверка без Neon: `npm run dev` (без DATABASE_URL) — JSON fallback.
