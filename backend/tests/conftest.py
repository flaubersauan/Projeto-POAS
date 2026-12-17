import os

os.environ.setdefault("JWT_SECRET_KEY", "test-access-secret-key-with-at-least-32-chars")
os.environ.setdefault(
    "JWT_REFRESH_SECRET_KEY", "test-refresh-secret-key-with-at-least-32-chars"
)
