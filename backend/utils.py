from collections import OrderedDict
from copy import deepcopy
from datetime import date, datetime, timezone
from enum import Enum
from hashlib import sha256
import json
import logging
import requests
from requests.exceptions import (
    ConnectionError,
    Timeout,
    TooManyRedirects,
    HTTPError,
    RequestException,
)
from threading import Lock
from time import monotonic
from urllib.parse import urlsplit

from exceptions import ExternalAPIException

logger = logging.getLogger(__name__)
_GET_DATA_CACHE: OrderedDict[str, tuple[float, dict]] = OrderedDict()
_GET_DATA_CACHE_LOCK = Lock()
_GET_DATA_CACHE_MAX_ENTRIES = 256


def str_to_date(date_string: str | None) -> date | None:
    if date_string and type(date_string) == date:
        return date_string

    return date.fromisoformat(date_string) if date_string else None


def get_enum_values(enum_class: type[Enum]) -> list:
    return [member.value for member in enum_class]


def get_now_datetime_utc():
    """
    Retorna no formato UTC (Tempo Universal Coordenado), o datetime do momento
    em que a função for executada.

    OBS: Necessário converter para o horário do usuário no FrontEnd.
    """
    return datetime.now(timezone.utc)


def _cache_key(url: str, params: dict | None, headers: dict | None) -> str:
    request_data = json.dumps(
        [url, params or {}, headers or {}], sort_keys=True, default=str
    )
    return sha256(request_data.encode("utf-8")).hexdigest()


def _read_cached_data(
    key: str | None, max_age_seconds: int
) -> tuple[dict, float] | None:
    if key is None or max_age_seconds <= 0:
        return None

    with _GET_DATA_CACHE_LOCK:
        cached = _GET_DATA_CACHE.get(key)
        if cached is None:
            return None
        cached_at, data = cached
        age_seconds = monotonic() - cached_at
        if age_seconds > max_age_seconds:
            del _GET_DATA_CACHE[key]
            return None
        _GET_DATA_CACHE.move_to_end(key)
        return deepcopy(data), age_seconds


def _store_cached_data(key: str, data: dict) -> None:
    with _GET_DATA_CACHE_LOCK:
        _GET_DATA_CACHE[key] = (monotonic(), deepcopy(data))
        _GET_DATA_CACHE.move_to_end(key)
        while len(_GET_DATA_CACHE) > _GET_DATA_CACHE_MAX_ENTRIES:
            _GET_DATA_CACHE.popitem(last=False)


def _serve_stale_data(
    key: str | None,
    cache_ttl_seconds: int,
    stale_if_error_seconds: int,
    url: str,
    error: Exception,
    status_code: int,
) -> dict | None:
    parts = urlsplit(url)
    target = f"{parts.netloc}{parts.path}"
    logger.warning(
        "External API request failed for %s (HTTP %s, %s)",
        target,
        status_code,
        type(error).__name__,
    )

    if key is None or stale_if_error_seconds <= 0:
        return None
    cached = _read_cached_data(
        key, cache_ttl_seconds + stale_if_error_seconds
    )
    if cached is None or cached[1] <= cache_ttl_seconds:
        return None

    logger.warning(
        "Serving stale external API response for %s (age %.0f seconds)",
        target,
        cached[1],
    )
    return cached[0]


def get_data(
    url: str,
    params: dict | None = None,
    headers: dict | None = None,
    *,
    cache_ttl_seconds: int = 0,
    stale_if_error_seconds: int = 0,
) -> dict:
    """
    Realiza uma requisição GET para uma API externa e retorna o JSON.

    Lança ExternalAPIException em vez de retornar None, permitindo que as rotas
    propaguem o erro com contexto adequado.

    Raises:
        ExternalAPIException: em qualquer falha de rede, timeout ou resposta HTTP
                          com status de erro (4xx / 5xx).
    """
    cache_key = _cache_key(url, params, headers) if cache_ttl_seconds > 0 else None
    cached = _read_cached_data(
        cache_key, cache_ttl_seconds + stale_if_error_seconds
    )
    if cached is not None and cached[1] <= cache_ttl_seconds:
        return cached[0]

    try:
        response = requests.get(url, params=params, headers=headers, timeout=10)
        response.raise_for_status()
        data = response.json()
        if not isinstance(data, dict):
            raise ExternalAPIException(
                "A API externa retornou uma resposta inválida.", status_code=502
            )
        if cache_key is not None:
            _store_cached_data(cache_key, data)
        return data

    except Timeout as exc:
        stale = _serve_stale_data(
            cache_key, cache_ttl_seconds, stale_if_error_seconds, url, exc, 504
        )
        if stale is not None:
            return stale
        raise ExternalAPIException(
            "A API externa está temporariamente indisponível.",
            status_code=504,
        ) from exc
    except ConnectionError as exc:
        stale = _serve_stale_data(
            cache_key, cache_ttl_seconds, stale_if_error_seconds, url, exc, 502
        )
        if stale is not None:
            return stale
        raise ExternalAPIException(
            "A API externa está temporariamente indisponível.",
            status_code=502,
        ) from exc
    except TooManyRedirects as exc:
        stale = _serve_stale_data(
            cache_key, cache_ttl_seconds, stale_if_error_seconds, url, exc, 502
        )
        if stale is not None:
            return stale
        raise ExternalAPIException(
            "A API externa está temporariamente indisponível.",
            status_code=502,
        ) from exc
    except HTTPError as exc:
        status = exc.response.status_code if exc.response is not None else 0
        stale = _serve_stale_data(
            cache_key,
            cache_ttl_seconds,
            stale_if_error_seconds,
            url,
            exc,
            status,
        )
        if stale is not None:
            return stale
        external_status = 404 if status == 404 else 429 if status == 429 else 502
        raise ExternalAPIException(
            "A API externa está temporariamente indisponível.",
            status_code=external_status,
        ) from exc
    except RequestException as exc:
        stale = _serve_stale_data(
            cache_key, cache_ttl_seconds, stale_if_error_seconds, url, exc, 502
        )
        if stale is not None:
            return stale
        raise ExternalAPIException(
            "A API externa está temporariamente indisponível.",
            status_code=502,
        ) from exc
