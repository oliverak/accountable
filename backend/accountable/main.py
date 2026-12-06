from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI

from . import config, db, errors
from .routers import activities, contacts, dashboard, deals, organizations, pipeline
from .seed import seed


def create_app(db_path: Path | None = None) -> FastAPI:
    """Build the app. The database is created and seeded on first start if the file is new."""
    path = db_path or config.db_path()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
        is_new = not path.exists()
        engine = db.make_engine(path)
        if is_new:
            seed(engine)
        else:
            db.create_all(engine)
        app.state.engine = engine
        yield
        engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    errors.install(app)
    for module in (organizations, contacts, deals, activities, pipeline, dashboard):
        app.include_router(module.router)

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
