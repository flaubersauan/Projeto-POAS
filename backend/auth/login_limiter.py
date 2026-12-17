from collections import OrderedDict, deque
from math import ceil
from threading import Lock
import time

from fastapi import HTTPException, status


class LoginAttemptLimiter:
    def __init__(
        self,
        max_attempts_per_email: int = 5,
        max_attempts_per_ip: int = 20,
        window_seconds: int = 900,
        max_buckets: int = 10_000,
    ):
        if (
            min(
                max_attempts_per_email,
                max_attempts_per_ip,
                window_seconds,
                max_buckets,
            )
            < 1
        ):
            raise ValueError("Os limites do rate limiter devem ser positivos")

        self.max_attempts_per_email = max_attempts_per_email
        self.max_attempts_per_ip = max_attempts_per_ip
        self.window_seconds = window_seconds
        self.max_buckets = max_buckets
        self._attempts: OrderedDict[tuple[str, str], deque[float]] = OrderedDict()
        self._lock = Lock()

    def check_and_record(self, ip_address: str, email: str) -> None:
        agora = time.monotonic()
        email_normalizado = email.strip().casefold()
        chaves = (("ip", ip_address), ("email", email_normalizado))
        limites = (self.max_attempts_per_ip, self.max_attempts_per_email)

        with self._lock:
            baldes = [self._obter_baldes(chave, agora) for chave in chaves]
            bloqueios = [
                (bala, limite)
                for bala, limite in zip(baldes, limites)
                if len(bala) >= limite
            ]
            if bloqueios:
                aguardar = max(
                    self.window_seconds - (agora - bala[0]) for bala, _ in bloqueios
                )
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Muitas tentativas de login. Tente novamente mais tarde.",
                    headers={"Retry-After": str(max(1, ceil(aguardar)))},
                )

            for bala in baldes:
                bala.append(agora)

    def registrar_sucesso(self, email: str) -> None:
        chave_email = ("email", email.strip().casefold())
        with self._lock:
            self._attempts.pop(chave_email, None)

    def _obter_baldes(self, chave: tuple[str, str], agora: float) -> deque[float]:
        bala = self._attempts.pop(chave, None)
        if bala is None:
            while len(self._attempts) >= self.max_buckets:
                self._attempts.popitem(last=False)
            bala = deque()

        limite_janela = agora - self.window_seconds
        while bala and bala[0] <= limite_janela:
            bala.popleft()

        self._attempts[chave] = bala
        return bala


login_attempt_limiter = LoginAttemptLimiter()
