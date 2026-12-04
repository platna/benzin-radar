# ⛽ Бензин Радар НН

[![Live Demo](https://img.shields.io/badge/GitHub%20Pages-Live%20Demo-10b981?style=for-the-badge&logo=github)](https://platna.github.io/benzin-radar/)
[![React](https://img.shields.io/badge/React-19-0ea5e9?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06b6d4?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=for-the-badge&logo=vite)](https://vite.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-slate?style=for-the-badge)](LICENSE)

Мобильное веб-приложение (PWA) для оперативного мониторинга наличия **АИ-95 / 95+**, очередей, перерывов на слив бензовоза и лимитов на ключевых АЗС **Нижнего Новгорода** по краудсорсинговым данным платформы ГдеБЕНЗ.

🔗 **Открыть приложение:** https://platna.github.io/benzin-radar/

![Интерфейс Бензин Радар НН](docs/screenshot.png)

---

## ✨ Возможности

- **Два района Нижнего Новгорода (28 целевых АЗС)**:
  - **Нагорная часть** — 17 АЗС (Лукойл, Teboil, Газпромнефть)
  - **Ленинский район** — 11 АЗС (Лукойл, Teboil, Газпромнефть)
- **Сводка дефицита в реальном времени**: доля станций с 95-м, количество свободных АЗС и АЗС с очередями.
- **Умная фильтрация и поиск**: по наличию 95-го, отсутствию очередей (`< 15 мин`), бренду (`Лукойл`, `Газпромнефть`, `Teboil`) и адресу.
- **Поиск «Рядом со мной» по GPS**:
  - автоматическое определение ближайшего района;
  - расчёт расстояния по формуле Гаверсинуса;
  - подъём наверх ближайших заправок с АИ-95 без очередей.
- **Детальный парсинг отметок водителей**:
  - приоритет свежей отметки водителя над общим списком;
  - распознавание `95 Экто` / `95 G-Drive` / `95+`, лимитов отпуска, слива бензовоза и светофора очередей;
  - индикация давности отметки по московскому времени (`МСК`) и отсечение устаревших отметок (> 24 ч).
- **Быстрая навигация в 1 тап**: маршрут с пробками в Яндекс Картах, карточки в 2ГИС и ГдеБЕНЗ.
- **Мобильный UX и PWA**: тёмная тема, жест Pull-to-refresh, автообновление при возврате во вкладку, мгновенный старт из кэша `localStorage` и установка на экран смартфона (Android + гайд для iOS).

---

## 🛠 Стек технологий

- **Frontend**: React 19, TypeScript (`strict`), Tailwind CSS v4, Lucide React
- **Сборка и тесты**: Vite 8, `tsc --noEmit`, встроенный раннер `node --test`
- **Данные**: JSON-эндпоинт на Google Apps Script (доступен без VPN)
- **Хостинг и CI/CD**: GitHub Actions → GitHub Pages

---

## 📁 Структура проекта

```text
├── .github/workflows/deploy.yml   # CI/CD: lint, test, build и деплой на GitHub Pages
├── docs/screenshot.png            # Скриншот интерфейса для README
├── public/                        # Иконки и PWA manifest.json
├── src/
│   ├── components/                # UI-компоненты (Header, Tabs, DeficitSummary, StationCard, модалки, Toast)
│   ├── data/mockStations.ts       # Канонический список 28 отслеживаемых АЗС НН
│   ├── hooks/                     # useStations, useGeolocation, usePullToRefresh, usePWAInstall
│   ├── types/station.ts           # Типы данных АЗС и фильтров
│   ├── utils/
│   │   ├── fuelLogic.ts           # Парсинг отметок, светофор очередей, whitelist, merge данных
│   │   ├── fuelLogic.test.ts      # Unit-тесты бизнес-логики
│   │   └── geo.ts                 # Расчёт расстояний (Гаверсинус) и центры районов
│   ├── App.tsx                    # Корневой компонент приложения
│   ├── index.css                  # Стили и анимации
│   └── main.tsx                   # Точка входа
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 🚀 Локальный запуск и проверка

Требуется **Node.js 22+** (рекомендуется Node 24).

```bash
# 1. Установка зависимостей
npm ci

# 2. Запуск dev-сервера
npm run dev

# 3. Проверка типов (strict TypeScript)
npm run lint

# 4. Запуск unit-тестов
npm test

# 5. Production-сборка (как для GitHub Pages)
npx vite build --base=./
```

### Переменные окружения (опционально)

По умолчанию приложение использует встроенный URL Google Apps Script. При необходимости можно переопределить эндпоинт в `.env.local` (см. [`.env.example`](.env.example)):

```env
VITE_STATIONS_API_URL="https://script.google.com/macros/s/.../exec"
```

---

## ⚙️ Деплой

Каждый push в ветку `main` автоматически запускает пайплайн [deploy.yml](.github/workflows/deploy.yml):

1. Установка зависимостей (`npm install`)
2. Сборка `npx vite build --base=./`
3. Публикация `dist/` на **GitHub Pages**

Перед пушем рекомендуется локально прогнать `npm run lint` и `npm test` (или добавить эти шаги в `deploy.yml`).

---

## 📄 Лицензия

Распространяется под лицензией [MIT](LICENSE).
