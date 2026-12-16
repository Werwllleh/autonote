# AutoNote — карта проекта

## Назначение и стек
**AutoNote** (`auto-notes.ru`, `my.auto-notes.ru`) — веб-приложение и API (монорепозиторий npm workspaces).
- **Стек:** Node.js / NestJS + Prisma (`apps/server`), клиентское SPA (`apps/client`, статика деплоится в `/var/www/auto-notes.ru/client`), общие пакеты (`packages/`), лендинг (`landing/`).

## Runtime и порты
- **PM2:** процесс `autonote-api` (`ecosystem.config.cjs`, `apps/server/dist/src/main.js`, порт `:3001`, `env_file: apps/server/.env`).
- **Nginx:** `/etc/nginx/sites-available/auto-notes.ru.conf`, `my.auto-notes.ru.conf` (проксируют API и `/uploads/` на `127.0.0.1:3001`).

## Структура директорий
- `apps/server/` — NestJS backend + Prisma (`src/pdf/` — генерация PDF через `pdfmake` + `assets/fonts/` с кириллическими шрифтами DejaVu)
- `apps/client/` — фронтенд-приложение (React + Vite + Tailwind + shadcn/ui; mobile-first, вкладки в карточке авто)
- `packages/` — общие библиотеки монорепозитория
- `landing/` — лендинг
- `nginx/`, `uploads/`, `logs/` — конфиги Nginx, загрузки и логи PM2
- `docs/`, `ROADMAP.md` — документация и дорожная карта

## Ключевые API-эндпоинты экспорта и документов
- `GET /api/expenses/:id/work-order/pdf?hidePrices=true|false` — заказ-наряд PDF по конкретной записи ТО/сервиса
- `POST /api/expenses/work-order/pdf` — сводный заказ-наряд PDF по категории ТО или выбранным записям
- `POST /api/parts/export/pdf` и `POST /api/parts/export/xlsx` — выборочная выгрузка списка запчастей (Название, Артикул, Количество — без цен)

## Основные команды
```bash
npm run dev:server                  # Dev-режим backend
npm run dev:client                  # Dev-режим client
npm run build:server                # Сборка backend
npm run build:client                # Сборка client
npm run lint                        # Линтинг client + server
npm run db:migrate                  # Prisma migrate dev
npm run db:generate                 # Prisma generate
./deploy.sh                         # Скрипт деплоя
```

## Трекинг задач и правила
- Проект использует **bd (beads)** для трекинга задач — см. [`AGENTS.md`](./AGENTS.md) (`bd ready`, `bd show`, `bd update`, `bd close`).
- Секреты хранятся в `apps/server/.env` и не дублируются в документации.
