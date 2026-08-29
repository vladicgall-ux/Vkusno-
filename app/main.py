import asyncio

import uvicorn

from app.bot import bot, dp, setup_menu_button
from app.config import PORT, VK_SYNC_INTERVAL_MINUTES
from app.server import app as fastapi_app
from app.vk_sync import sync_loop


async def main():
    await setup_menu_button()

    server = uvicorn.Server(uvicorn.Config(fastapi_app, host="0.0.0.0", port=PORT, log_level="info"))

    await asyncio.gather(
        dp.start_polling(bot),
        server.serve(),
        sync_loop(VK_SYNC_INTERVAL_MINUTES),
    )


if __name__ == "__main__":
    asyncio.run(main())
