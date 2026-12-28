FITLIFE — ВЕБ-ПРИЛОЖЕНИЕ ФИТНЕС-ЦЕНТРА
ИНСТРУКЦИЯ ПО РАЗВЁРТЫВАНИЮ, АДРЕСА, ДЕМО-АККАУНТЫ, БАЗА ДАННЫХ
================================================================


1. РАЗВЁРТЫВАНИЕ НА ДРУГОЙ МАШИНЕ
---------------------------------

СПОСОБ 1 — DOCKER 
Требование: установленный Docker Desktop (Windows — с WSL 2).
Node.js и PostgreSQL ставить не нужно: всё упаковано в образы.

  1) Установите Docker Desktop: https://www.docker.com/products/docker-desktop
     дождитесь статуса "Engine running".
  2) Склонируйте репозиторий и перейдите в папку проекта:
       git clone <URL_РЕПОЗИТОРИЯ> fitlife
       cd fitlife
  3) Поднимите стенд:
       - Windows: двойной клик по docker-start.bat
       - любая ОС: docker compose up -d --build
  4) Откройте сайт: http://localhost:4000

Первый запуск 3-8 минут (скачивание образов и сборка), повторные — секунды.
Данные базы хранятся в томе fitlife-pg и переживают перезапуск контейнеров.
Остановка стенда: docker-stop.bat или docker compose down (данные сохраняются).

СПОСОБ 2 — БЕЗ DOCKER (WINDOWS)
Требование: Node.js 22+ (https://nodejs.org).

  1) В корне проекта запустите start.bat — скрипт соберёт клиент
     и поднимет сервер на порту 4000.
     То же вручную:
       cd fitlife-react
       npm ci
       npm run build
       cd ..\server
       npm ci
       npm start
  2) Без переменной DATABASE_URL сервер работает в резервном режиме
     файлового хранилища (server/data/db.json) — функциональность та же.
  3) Чтобы подключить локальный PostgreSQL: скопируйте server/.env.example
     в server/.env и пропишите
     DATABASE_URL=postgres://пользователь:пароль@localhost:5432/fitlife


2. АДРЕСА
---------
Сайт .......................... http://localhost:4000
Документация API (Swagger UI) . http://localhost:4000/api/docs
Проверка живости сервера ...... http://localhost:4000/api/health

В Swagger UI доступны все операции REST API с примерами и кнопкой Try it out:
бронирование, отмена, расписание, авторизация, оплата, сброс демо-данных.


3. ДЕМО-АККАУНТЫ
----------------
Клиент .... alexey@fitlife.com / fitlife123
Тренер .... maxim@fitlife.com  / trainer123

Новые аккаунты клиентов создаются через регистрацию на сайте.
Роль тренера назначается напрямую в таблице users (поле role).


4. БАЗА ДАННЫХ (POSTGRESQL 16, СТЕНД DOCKER)
--------------------------------------------
Хост (снаружи) ............... localhost
Порт (снаружи) ............... 5433
Хост и порт внутри сети ...... db:5432
База данных .................. fitlife
Пользователь ................. fitlife
Пароль ....................... fitlife

Консоль psql внутри контейнера:
  docker compose exec db psql -U fitlife -d fitlife

Подключение через pgAdmin:
  Servers -> Register -> Server -> вкладка Connection:
  Host: localhost, Port: 5433, Maintenance database: fitlife,
  Username: fitlife, Password: fitlife -> Save.

