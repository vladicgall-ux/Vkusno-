"""Корневая точка входа для панелей хостинга, которые автоматически ищут
`main.py` в корне проекта (например, BotHost). Логика приложения — в
app/main.py; здесь только запуск, чтобы не дублировать код.
"""

import asyncio

from app.main import main

if __name__ == "__main__":
    asyncio.run(main())
