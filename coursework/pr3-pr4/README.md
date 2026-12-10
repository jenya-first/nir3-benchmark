# Практические работы № 3 и № 4
     
- [ПР3 — теория и план эксперимента](pr3-report.md)
- [ПР4 — стенд и результаты](pr4-report.md)
- [Графики основной серии](figures/)
     
Команды выполняются из корня репозитория в окружении, описанном в [README проекта](../../README.md).
     
```powershell
node coursework/pr3-pr4/run.mjs aa
node coursework/pr3-pr4/run.mjs main
docker compose -f infra/compose.yaml stop
node coursework/pr3-pr4/run.mjs repeat
```
     
Результаты новых запусков сохраняются в `artifacts/measurements/astro/`. Для повторного анализа укажите каталог конкретной серии.
     
```powershell
node coursework/pr3-pr4/analyze.mjs main <каталог-прогона>
```
     
Для функциональной проверки Next.js используйте [инструкцию запуска Next.js](../../docs/frameworks/next.md) и браузерные тесты из `tests/e2e/`. Для межстекового сравнения бизнес-разметки задайте `BENCHMARK_REFERENCE_DOM` с путём к JSON-вложению `business-dom-parity` из предыдущего прогона Astro.
