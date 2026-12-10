# Nazariy material — yozish formati

Each lesson gets one file per language: `materials-src/<lang>/<key>.md`
- `<lang>` is `uz`, `en` or `ru`.
- `<key>` is `module-lesson`, zero-based (e.g. `0-0` = module 1 lesson 1, `3-5` = module 4 lesson 6).

## Allowed markup (a small Markdown subset — nothing else)
- First line: `# Lesson title` (in that language, same as the course title).
- `## Section`, `### Subsection`.
- Paragraphs separated by a blank line.
- `- item` bullet lists, `1. item` numbered lists (no nesting).
- Pipe tables with a header row and a `|---|---|` separator line.
- Fenced code blocks with ``` for Cisco commands, CLI output, address calculations or small ASCII diagrams.
- Callout boxes: lines starting with `> ` (e.g. `> **Eslatma:** ...`, `> **Note:** ...`, `> **Важно:** ...`).
- Inline `**bold**` and `` `code` ``.
- No images, no links, no HTML, no emoji.

## Required structure (section names in the file's language)
| uz | en | ru |
|---|---|---|
| Kirish | Introduction | Введение |
| Asosiy tushunchalar | Key concepts | Основные понятия |
| Batafsil tushuntirish (with ### subsections) | In detail | Подробно |
| a comparison/summary table somewhere | | |
| Amaliy misol (commands/calculations/labs) | Practical example | Практический пример |
| Ko'p uchraydigan xatolar | Common mistakes | Типичные ошибки |
| Xulosa | Summary | Итоги |
| O'z-o'zini tekshirish savollari (5 numbered open questions, no answers) | Self-check questions | Вопросы для самопроверки |

Length: 900–1400 words per lesson. Uzbek in Latin script with the plain apostrophe (o', g').
