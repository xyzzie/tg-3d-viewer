# TG 3D Viewer — просмотрщик 3D-моделей внутри Telegram

Telegram Mini App по той же лёгкой схеме, что и `tictactoe_tg` (один `index.html` + серверные функции Vercel `api/`).

## Как это работает для пользователя
1. Любой человек открывает Mini App и жмёт **«Загрузить 3D»** (`.glb`, `.gltf`, `.obj`, `.fbx`, `.stl`, до 50 МБ).
2. Выбирает красивый ракурс 3D-модели и жмёт **«Отправить в чат»**.
3. Приложение само делает скриншот-превью выбранного ракурса, загружает модель и превью в **Vercel Blob**, и через Telegram `shareMessage` отправляет в выбранный чат **фото-превью модели с кнопкой «🧊 Покрутить в 3D»**.
4. Собеседник нажимает кнопку прямо под превью — открывается Mini App и сразу загружается именно эта 3D-модель.

## Запуск за 3 шага (как было с `tictactoe_tg`)

### Шаг 1. GitHub → Vercel
1. Создай новый репозиторий на GitHub (например `tg-3d-viewer`) и запушь туда эту папку.
2. Зайди на [vercel.com](https://vercel.com) → **Add New Project** → импортируй репозиторий `tg-3d-viewer` → **Deploy**.
3. Получишь HTTPS-адрес вида `https://tg-3d-viewer.vercel.app`.

### Шаг 2. Подключи Vercel Blob (бесплатное хранилище для 3D-файлов и превью)
1. Внутри проекта на Vercel открой вкладку **Storage** → **Create Database** → **Blob** → подключи к проекту.
2. Vercel автоматически добавит переменную `BLOB_READ_WRITE_TOKEN` в проект.

### Шаг 3. Создай бота и Mini App в `@BotFather`
1. В `@BotFather` создай нового бота (`/newbot`) и скопируй его `BOT_TOKEN`.
2. Там же создай Mini App (`/newapp`), укажи ссылку на твой проект в Vercel (`https://tg-3d-viewer.vercel.app`) и короткое имя, например `viewer`. Получится ссылка `https://t.me/<имя_бота>/viewer`.
3. В **Vercel → Settings → Environment Variables** добавь 2 переменные:
   - `BOT_TOKEN` = токен бота из `@BotFather`
   - `APP_LINK` = `https://t.me/<имя_бота>/viewer`
4. Нажми **Redeploy** в Vercel — всё готово!
