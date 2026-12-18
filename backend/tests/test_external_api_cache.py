from types import SimpleNamespace

import pytest
from requests.exceptions import HTTPError

import utils
from exceptions import ExternalAPIException


class FakeResponse:
    def __init__(self, data=None, status_code=200):
        self.data = data
        self.status_code = status_code

    def raise_for_status(self):
        if self.status_code >= 400:
            raise HTTPError(response=SimpleNamespace(status_code=self.status_code))

    def json(self):
        return self.data


@pytest.fixture(autouse=True)
def clear_get_data_cache():
    with utils._GET_DATA_CACHE_LOCK:
        utils._GET_DATA_CACHE.clear()
    yield
    with utils._GET_DATA_CACHE_LOCK:
        utils._GET_DATA_CACHE.clear()


def test_get_data_caches_successful_response_and_returns_a_copy(monkeypatch):
    calls = []

    def fake_get(*_args, **_kwargs):
        calls.append(True)
        return FakeResponse({"results": [1]})

    monkeypatch.setattr(utils.requests, "get", fake_get)

    first = utils.get_data("https://api.example/items", cache_ttl_seconds=60)
    first["results"].append(2)
    second = utils.get_data("https://api.example/items", cache_ttl_seconds=60)

    assert calls == [True]
    assert second == {"results": [1]}


def test_get_data_serves_stale_response_when_external_api_is_rate_limited(monkeypatch):
    now = [100.0]
    calls = []

    def fake_get(*_args, **_kwargs):
        calls.append(True)
        if len(calls) == 1:
            return FakeResponse({"results": ["cached"]})
        return FakeResponse(status_code=429)

    monkeypatch.setattr(utils, "monotonic", lambda: now[0])
    monkeypatch.setattr(utils.requests, "get", fake_get)

    cached = utils.get_data(
        "https://api.example/items",
        cache_ttl_seconds=60,
        stale_if_error_seconds=3600,
    )
    now[0] += 61
    stale = utils.get_data(
        "https://api.example/items",
        cache_ttl_seconds=60,
        stale_if_error_seconds=3600,
    )

    assert stale == cached
    assert calls == [True, True]


def test_external_api_error_does_not_expose_request_url(monkeypatch):
    monkeypatch.setattr(
        utils.requests,
        "get",
        lambda *_args, **_kwargs: FakeResponse(status_code=429),
    )

    with pytest.raises(ExternalAPIException) as error:
        utils.get_data("https://api.example/items?token=secret")

    assert error.value.status_code == 429
    assert "secret" not in error.value.message
    assert "api.example" not in error.value.message
