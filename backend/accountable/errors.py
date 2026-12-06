"""One 422 format for every validation error: {"detail": ..., "errors": {field: message}}."""

from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from .schemas import INVALID, REQUIRED
from .services.records import FieldError

SUMMARY = "Some fields need attention"
FORM = "form"  # key for errors that belong to no single field


def _message(error: dict[str, Any], field: str) -> str:
    if error["type"] == "missing":
        return REQUIRED.get(field, "This field is required")
    if error["type"] == "value_error":
        return str(error["ctx"]["error"]) if "ctx" in error else error["msg"]
    if field in INVALID:
        return INVALID[field]
    return error["msg"]


def field_errors(errors: list[dict[str, Any]]) -> dict[str, str]:
    result: dict[str, str] = {}
    for error in errors:
        loc = [part for part in error["loc"] if part not in ("body", "query", "path")]
        if error["type"] == "json_invalid":
            field, message = FORM, "The request could not be read"
        elif loc:
            field = str(loc[0])
            message = _message(error, field)
        else:
            field, message = FORM, _message(error, FORM)
        result.setdefault(field, message)
    return result


def _response(errors: dict[str, str]) -> JSONResponse:
    return JSONResponse(status_code=422, content={"detail": SUMMARY, "errors": errors})


def install(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def _validation(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        return _response(field_errors(list(exc.errors())))

    @app.exception_handler(FieldError)
    async def _field(_request: Request, exc: FieldError) -> JSONResponse:
        return _response(exc.errors)
