
import logging
import time
import uuid

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


logger = logging.getLogger("nioryx.requests")


class RequestTracingMiddleware(BaseHTTPMiddleware):
    """
    Assign a unique ID to every incoming API request
    and record its processing time and HTTP status.
    """

    async def dispatch(
        self,
        request: Request,
        call_next
    ) -> Response:

        request_id = str(uuid.uuid4())
        start_time = time.perf_counter()

        request.state.request_id = request_id

        try:
            response = await call_next(request)

            duration_ms = round(
                (time.perf_counter() - start_time) * 1000,
                2
            )

            response.headers["X-Request-ID"] = request_id

            logger.info(
                "Request completed | request_id=%s | "
                "method=%s | path=%s | status=%s | duration_ms=%s",
                request_id,
                request.method,
                request.url.path,
                response.status_code,
                duration_ms
            )

            return response

        except Exception:
            duration_ms = round(
                (time.perf_counter() - start_time) * 1000,
                2
            )

            logger.error(
                "Request interrupted | request_id=%s | "
                "method=%s | path=%s | duration_ms=%s",
                request_id,
                request.method,
                request.url.path,
                duration_ms
            )

            raise
