export interface CaseProject {
  num: string
  tag: string
  car: string
  headline: string
  savings: string
  metrics: Array<{ label: string; value: string }>
  badges: string[]
  dialog: {
    user: string
    assistant: string
  }
  partLink: string
  partLabel: string
}

export interface BrandCardItem {
  brand: string
  segment: string
  spec: string
  logo: string
}

export interface BattleRow {
  metric: string
  notebook: string
  excel: string
  autonote: string
}

export interface FaqItem {
  q: string
  a: string
}

export interface TelemetryHotspot {
  id: string
  chapterIndex: number
  label: string
  metric: string
  detail: string
  x: number
  y: number
  accent: "coral" | "cyan"
}

export const TELEMETRY_HOTSPOTS: TelemetryHotspot[] = [
  {
    id: "engine",
    chapterIndex: 1,
    label: "ДВС и регламент ТО",
    metric: "600 км до ТО",
    detail: "Масло 5W-30 ACEA A5/B5 · фильтр Mann W81180 уже на складе",
    x: 68,
    y: 44,
    accent: "coral",
  },
  {
    id: "tires",
    chapterIndex: 2,
    label: "Шины и ходовая",
    metric: "6.8 / 7.2 мм",
    detail: "Continental PremiumContact 6 · учёт пробега комплектов",
    x: 73,
    y: 67,
    accent: "cyan",
  },
  {
    id: "brakes",
    chapterIndex: 2,
    label: "Тормоза и OEM-склад",
    metric: "OEM Direct",
    detail: "Sangsin SP1399 / Brembo P06106 · прямые ссылки на Autodoc",
    x: 26,
    y: 67,
    accent: "cyan",
  },
  {
    id: "passport",
    chapterIndex: 3,
    label: "PDF-паспорт и чеки",
    metric: "+15% к цене",
    detail: "Чеки WebP 1600px, заказ-наряды PDF и публичная история авто",
    x: 42,
    y: 35,
    accent: "coral",
  },
]

export const CHAPTER_TITLES = [
  { id: "chapter-ivanych", index: "01", label: "AI-механик Иваныч" },
  { id: "chapter-garage", index: "02", label: "Чеки, склад и шины" },
  { id: "chapter-pdf", index: "03", label: "Заказ-наряды и PDF" },
  { id: "chapter-pwa", index: "04", label: "PWA и офлайн-режим" },
]

export const CASE_PROJECTS: CaseProject[] = [
  {
    num: "01",
    tag: "БОЛЬШОЕ ТО · 160 000 КМ",
    car: "KIA Rio III (Рестайлинг) 1.6 MT",
    headline: "Расчёт регламента ТО и заказ свечей NGK без переплат",
    savings: "14 500 ₽",
    metrics: [
      { label: "Точность подбора", value: "100%" },
      { label: "Экономия времени", value: "3 часа" },
      { label: "Артикулы Autodoc", value: "OEM Direct" },
    ],
    badges: ["Регламент 160 000 км", "OEM Спецификация", "Autodoc Direct"],
    dialog: {
      user: "Иваныч, пробег 159 400 км. Что по регламенту делать?",
      assistant:
        "До замены моторного масла осталось 600 км. Пора менять свечи зажигания. Подобрал оригинал Hyundai/Kia 18846-10060 и аналог NGK 1578. Масляный фильтр Mann W81180 уже лежит на твоём складе в гараже!",
    },
    partLink: "https://www.autodoc.ru/man/647/part/1884610060",
    partLabel: "Свечи 18846-10060 на Autodoc",
  },
  {
    num: "02",
    tag: "НЕМЕЦКИЙ ДОПУСК · BMW LL-04",
    car: "BMW 320d G20 xDrive (B47)",
    headline: "Строгий контроль допусков масел и подбор колодок Brembo",
    savings: "28 000 ₽",
    metrics: [
      { label: "Допуск масла", value: "BMW LL-04" },
      { label: "Склад гаража", value: "1 фильтр в наличии" },
      { label: "Сохранность гарантии", value: "100%" },
    ],
    badges: ["Допуск BMW LL-04", "Brembo Ceramic", "Гаражный склад"],
    dialog: {
      user: "Какие передние колодки взять, чтобы не скрипели и не пылили?",
      assistant:
        "Для твоих тормозов 348 мм рекомендую комплект Brembo P06106 с керамикой либо оригинальные 34106888459. Датчик износа 34356870351 тоже добавлен в быстрый заказ на Автодоке.",
    },
    partLink: "https://www.autodoc.ru/man/511/part/34106888459",
    partLabel: "Колодки 34106888459 на Autodoc",
  },
  {
    num: "03",
    tag: "НОВЫЙ АВТО · ГАРАНТИЯ ДИЛЕРА",
    car: "Geely Monjaro 2.0T 4WD",
    headline: "Скан заказ-нарядов с камеры и сохранение чеков в WebP",
    savings: "19 200 ₽",
    metrics: [
      { label: "Оцифровка чека", value: "1.2 сек" },
      { label: "Формат фото", value: "WebP 1600px" },
      { label: "При продаже авто", value: "+15% к цене" },
    ],
    badges: ["Скан заказ-наряда", "Вечное хранилище", "WebP Фото"],
    dialog: {
      user: "Зафиксируй нулевое ТО у дилера на 25 400 руб, прикрепил фото заказ-наряда",
      assistant:
        "Расход успешно внесён: ТО на 25 400 ₽. Фото заказ-наряда сжато в WebP без потери чёткости печатей и привязано к истории авто. Одометр зафиксирован: 5 120 км.",
    },
    partLink: "https://www.autodoc.ru",
    partLabel: "Каталог OEM на Autodoc",
  },
]

export const BRAND_CARDS: BrandCardItem[] = [
  { brand: "BMW", segment: "Баварский концерн", spec: "Допуски LL-01 / LL-04 · VIN-подбор", logo: "/brands/bmw.svg" },
  { brand: "Mercedes-Benz", segment: "Премиум сегмент", spec: "MB 229.5 / 229.52 · Регламент ASSYST", logo: "/brands/mercedes.svg" },
  { brand: "Audi", segment: "Премиум VAG", spec: "VW 504 / 507 · S-Tronic и Quattro", logo: "/brands/audi.svg" },
  { brand: "Volkswagen", segment: "Немецкий стандарт", spec: "TSI / TDI · Регламент DSG и ТО", logo: "/brands/volkswagen.svg" },
  { brand: "Porsche", segment: "Спорт и гран-туризмо", spec: "Допуски A40 / C30 · Заводские ТО", logo: "/brands/porsche.svg" },
  { brand: "Toyota", segment: "Японская надёжность", spec: "Гибриды и ДВС · Точные интервалы", logo: "/brands/toyota.svg" },
  { brand: "KIA", segment: "Корейский бестселлер", spec: "Gamma / Smartstream · OEM-аналоги", logo: "/brands/kia.svg" },
  { brand: "Hyundai", segment: "Корейский концерн", spec: "Регламент 15 000 км · Подбор Autodoc", logo: "/brands/hyundai.svg" },
  { brand: "Volvo", segment: "Скандинавская школа", spec: "VCC RBS0-2AE · Контроль ГРМ", logo: "/brands/volvo.svg" },
  { brand: "Mazda", segment: "SkyActiv технология", spec: "Интервалы 7 500 / 15 000 км", logo: "/brands/mazda.svg" },
  { brand: "Subaru", segment: "Симметричный привод", spec: "Boxer · Масла и дифференциалы", logo: "/brands/subaru.svg" },
  { brand: "Škoda", segment: "Практичный VAG", spec: "VW 502 / 504 · Карты ТО по пробегу", logo: "/brands/skoda.svg" },
  { brand: "Nissan", segment: "Кроссоверы и седаны", spec: "Контроль CVT · OEM-расходники", logo: "/brands/nissan.svg" },
  { brand: "Honda", segment: "Инженерная классика", spec: "i-VTEC · Точные жидкости и фильтры", logo: "/brands/honda.svg" },
  { brand: "Ford", segment: "Европейская линейка", spec: "WSS-M2C913-D · Регламент и склад", logo: "/brands/ford.svg" },
]

export const KEY_FIGURES = [
  {
    value: "2 сек",
    label: "На фиксацию заправки или ТО одной строкой в чате",
    variant: "accent" as const,
    spanClass: "md:col-span-3",
  },
  {
    value: "99.8%",
    label: "Точность подбора OEM-артикулов и регламентов 100+ марок",
    variant: "glass" as const,
    spanClass: "md:col-span-4",
  },
  {
    value: "24/7",
    label: "Иваныч на связи без выходных · 0 ₽ переплат за навязанные работы в сервисах",
    variant: "deep" as const,
    spanClass: "md:col-span-5",
  },
]

export const BATTLE_COMPARISON: BattleRow[] = [
  {
    metric: "Скорость записи расхода",
    notebook: "Искать ручку, писать от руки в бардачке",
    excel: "Тяжело открывать таблицы со смартфона на морозе",
    autonote: "2 секунды в чате: «Заправился на 2500, 45л» — Иваныч сделает всё сам",
  },
  {
    metric: "Подбор запчастей и регламент",
    notebook: "Штудировать форумные ветки и отзывы",
    excel: "Ручной поиск в Google и десятки вкладок",
    autonote: "Оригиналы + надёжные аналоги со ссылками на Автодок прямо в диалоге",
  },
  {
    metric: "Контроль остатка до ТО",
    notebook: "Легко забыть и проехать регламентные 10 000 км",
    excel: "Нужно вручную писать формулы одометра",
    autonote: "Иваныч автоматически обновляет одометр и напомнит за 1 000 км до ТО",
  },
  {
    metric: "Сохранность чеков и заказ-нарядов",
    notebook: "Термобумага выцветает в ноль через 6 месяцев",
    excel: "Файлы фото разбросаны по галерее смартфона",
    autonote: "Авто-сжатие в WebP с камеры, чёткие печати навсегда привязаны к расходу",
  },
  {
    metric: "Продажа автомобиля на вторичке",
    notebook: "Словам без документов покупатели не верят",
    excel: "Самодельная табличка выглядит сомнительно",
    autonote: "Фирменный PDF-паспорт, заказ-наряды и публичная страница (+15% к цене)",
  },
]

export const FAQ_LIST: FaqItem[] = [
  {
    q: "Чем AutoNotes отличается от обычного блокнота или таблицы в Excel?",
    a: "AutoNotes экономит время: заправку можно записать за 2 секунды в чате с ассистентом Иванычем. Сервис автоматически пересчитывает средний расход топлива, ведёт учёт одометра, напоминает о регламентном ТО и подбирает проверенные запчасти на Autodoc.ru. Фото чеков сжимаются в формат WebP и не выцветают со временем.",
  },
  {
    q: "Как AI-механик Иваныч помогает экономить на ТО и ремонте?",
    a: "Иваныч знает карту регламентных работ более 100 мировых марок. Он заранее подскажет, какие расходники пора менять, проверит гаражный склад (чтобы вы не купили фильтр или масло повторно) и предоставит ссылки на оригинальные OEM-артикулы и проверенные аналоги без сервисных наценок.",
  },
  {
    q: "Как AutoNotes помогает продать автомобиль дороже на вторичном рынке?",
    a: "AutoNotes формирует интерактивный PDF-паспорт, заказ-наряды и публичную онлайн-страницу автомобиля с прозрачной историей заправок и чеков. Покупатели видят реальный пробег и регулярность ТО, что устраняет торг и повышает ликвидность автомобиля на 10–15%.",
  },
  {
    q: "Нужно ли скачивать приложение из App Store или Google Play?",
    a: "Нет, AutoNotes работает как прогрессивное веб-приложение (PWA). Вы можете добавить ярлык сервиса на рабочий стол iPhone или Android в один клик прямо из браузера. Приложение поддерживает работу в офлайн-режиме.",
  },
  {
    q: "Сервис AutoNotes платный или бесплатный?",
    a: "Базовый функционал сервиса, включая учёт расходов, одометр, работу с Иванычем, заказ-наряды PDF и гаражный склад, предоставляется бесплатно.",
  },
]
