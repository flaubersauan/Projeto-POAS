import asyncio

import main


def test_refresh_cleanup_runs_until_application_shutdown(monkeypatch):
    chamadas = []
    monkeypatch.setattr(
        main,
        "_remover_tokens_refresh_expirados",
        lambda: chamadas.append(True) or 0,
    )
    monkeypatch.setattr(main, "REFRESH_TOKEN_CLEANUP_INTERVAL_SECONDS", 0.001)

    async def execute_lifespan():
        async with main.lifespan(main.app):
            await asyncio.sleep(0.05)

    asyncio.run(execute_lifespan())

    assert chamadas
