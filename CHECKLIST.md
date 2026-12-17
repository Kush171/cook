# Чек-лист: с нуля до запуска

Порядок шагов, чтобы разнести проект с архива на ваш компьютер (например, C:\prostaya-pishcha) и до живого деплоя.

## A. После разархивации

- [ ] Разархивировать проект в отдельную папку (не в `node_modules`). Путь — например, `C:\prostaya-pishcha`.
- [ ] Открыть терминал в папке проекта.
- [ ] `npm install` (ставит зависимости, ~1-2 мин).
- [ ] `cp .env.example .env` и заполнить `DATABASE_URL` (Neon pooled) и `SESSION_SECRET` (сгенерировать: `openssl rand -hex 32`, или в PowerShell: `(1..32 | ForEach-Object { "{0:x2}" -f (Get-Random -Maximum 256) }) -join ""`).

## B. База данных (первый запуск с Neon)

- [ ] `npm run db:migrate` — создаёт 13 таблиц в Neon. (Если команда не видит DATABASE_URL — проверьте, что `.env` заполнен.)
- [ ] Проверить таблицы в Neon → SQL Editor → `\dt` — должно 13 таблиц.

## C. Локальная проверка (dev)

- [ ] `npm run dev` → открыть http://localhost:3000
- [ ] Главная страница открывается (81 рецепт загружается).
- [ ] `/register` → создать аккаунт → перейти в профиль
- [ ] `/login` → войти с тем же email/паролем
- [ ] Neon → SQL Editor: `select email, name from users;` — строка в БД

## D. Push в GitHub

- [ ] Инициализировать репозиторий (если ещё нет): `git init -b main`
- [ ] `git add -A` → проверить `git status` — там НЕТ `.env` и `data/app-store.json`
- [ ] `git commit -m "v1"`
- [ ] `git remote add origin https://github.com/Kush171/cook.git`
- [ ] `git push -u origin main`

## E. Vercel

- [ ] vercel.com → Sign in → Add New… → Project → импортировать `Kush171/cook`
- [ ] Framework: **Next.js** (авто)
- [ ] Environment Variables (Production + Preview):
      - `DATABASE_URL` = pooled-Neon URI
      - `SESSION_SECRET` = то же, что в .env
- [ ] Deploy → чек-лист E:
      - [ ] Главная открывается
      - [ ] `/register` → создать аккаунт
      - [ ] В Neon проверить строку в таблице `users`

## F-1. Восстановление пароля (email-код)

- [x] `/forgot-password` — страница сброса пароля
- [x] `POST /api/auth/request-password-reset` — запрос и отправка кода (не раскрывает существование аккаунта)
- [x] `POST /api/auth/reset-password` — подтверждение кода + установка нового пароля
- [ ] После деплоя — проверить: написать email → письмо с кодом → код → новый пароль → вход

## F. (Опционально) Google-вход — следующий шаг

- [ ] Google Cloud Console → Credentials → OAuth 2.0 Client (Web) → получить Client ID
- [ ] Authorized JavaScript origins: добавить Vercel-домен и localhost
- [ ] Vercel env: `GOOGLE_CLIENT_ID` и `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
- [ ] Redeploy → кнопка «Войти через Google» появляется на `/login` и `/register`
- [ ] Проверить вход через Google + строка в Neon

## G. Если что-то не работает

| Симптом | Решение |
|---|---|
| Главная 500, в логе `SERVER_SECRET`/`SESSION_SECRET` | Добавьте SESSION_SECRET в Vercel env |
| `/register` 503 или `Neon` ошибкой | Проверьте DATABASE_URL (pooled, `?sslmode=require`), перезапустите деплой |
| `/register` 500 «Не удалось создать аккаунт» | Проверьте миграцию (`db:migrate`) и таблицу `users` |
| Google-кнопка «не настроен» | Добавьте GOOGLE_CLIENT_ID + NEXT_PUBLIC_GOOGLE_CLIENT_ID и передеплойте |
| `data/app-store.json` попадает в репо | Не коммитить — это локальный fallback (уже в .gitignore) |

## Не забыть перед коммитом

- [ ] В `.gitignore` добавлено: `.env`, `node_modules/`, `.next/`, `data/app-store.json` — все уже сюда добавлены из коробки
- [ ] `.env` и `data/` НЕ должны быть в `git ls-files` после `git add -A`
