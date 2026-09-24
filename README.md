# Converti

Десктопное приложение для конвертации файлов. Electron + Vue 3 + TypeScript.

## Установка

```bash
npm install
npm run dev
```

Для форматов ODF (ODT, ODS, ODP, ODG), RTF и PPTX нужен установленный
[LibreOffice](https://www.libreoffice.org/). Приложение ищет `soffice.exe` в
`%PROGRAMFILES%`, `%PROGRAMFILES(X86)%`, `C:\Users\Public\LibreOffice` и по пути
из переменной окружения `LIBRE_OFFICE_EXE`. Без LibreOffice остальные форматы
работают как обычно.

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` | Запуск в режиме разработки |
| `npm run build` | Сборка в `out/` |
| `npm run dist:win` | Установщик и portable-сборка в `dist/` |
| `npm run check` | Линт, проверка типов и тесты |
| `npm run lint` | Только ESLint |
| `npm run typecheck` | Только проверка типов |
| `npm test` | Только тесты |

## Поддерживаемые конвертации

Матрица допустимых пар живёт в одном месте — [`src/shared/formats.ts`](src/shared/formats.ts),
и её используют и интерфейс, и main-процесс. Интерфейс не может предложить пару,
которую некому обработать.

| Из | В | Движок |
|---|---|---|
| PNG, JPEG, WEBP, GIF, TIFF, AVIF | друг в друга | sharp |
| DOCX | PDF, HTML, TXT, ODT, RTF | mammoth, Chromium, LibreOffice |
| PDF | TXT, HTML, DOCX | unpdf (pdf.js), docx |
| TXT, HTML | PDF, DOCX, друг в друга, ODT, RTF | Chromium, docx, LibreOffice |
| ODT, RTF | PDF, DOCX, TXT, HTML | LibreOffice |
| XLSX, CSV, ODS | друг в друга | SheetJS, LibreOffice |
| PPTX, ODP | друг в друга, PDF | LibreOffice |
| SVG | PNG, JPEG, WEBP, GIF, TIFF, AVIF, PDF | sharp, Chromium |
| ODG | SVG, PNG, JPEG, PDF | LibreOffice |
| MP3, WAV, FLAC, OGG, AAC | друг в друга | ffmpeg |
| MP4, AVI, MKV, MOV, WEBM | друг в друга и в аудио | ffmpeg |

Ограничения:

- **PDF → DOCX переносит только текст.** Вёрстка, картинки и таблицы теряются:
  восстановить исходный макет PDF в DOCX может только специализированный
  коммерческий движок.
- PDF без текстового слоя (скан) конвертировать нечем — нужен OCR, приложение
  сообщит об этом вместо создания пустого файла.
- BMP не поддерживается: sharp не умеет ни читать, ни писать этот формат.

## Структура

```
src/
  main/          # Electron main: конвертеры, IPC, утилиты
    converters/  # По конвертеру на категорию форматов
    utils/       # Пути к soffice/ffmpeg, кодировки, HTML→PDF, имена файлов
  preload/       # contextBridge, единственный источник типов window.api
  renderer/      # Vue 3 + Pinia
  shared/        # Типы и реестр форматов, общие для main и renderer
```

## Тесты

```bash
npm test
```

Покрыты чистая логика (матрица форматов, выбор имени файла, кодировки,
форматирование размеров) и реальные конвертации PDF/TXT/HTML/XLSX/изображений —
на настоящих файлах, с заглушкой Electron. Конвертации через LibreOffice и
ffmpeg тестами не покрыты: им нужны внешние программы.
