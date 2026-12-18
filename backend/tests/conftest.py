import os

import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session

os.environ.setdefault("JWT_SECRET_KEY", "test-access-secret-key-with-at-least-32-chars")
os.environ.setdefault(
    "JWT_REFRESH_SECRET_KEY", "test-refresh-secret-key-with-at-least-32-chars"
)

import models
from models.base import Base


@pytest.fixture
def db_session():
    engine = create_engine("sqlite:///:memory:")

    @event.listens_for(engine, "connect")
    def enable_sqlite_foreign_keys(connection, _record):
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    try:
        with Session(engine) as session:
            yield session
    finally:
        engine.dispose()
