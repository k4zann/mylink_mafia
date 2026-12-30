from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.city.router import router as city_router
from app.core import auth, positions, users
from app.feed.router import router as feed_router
from app.feed.studio import router as studio_router
from app.feed.uploads import router as uploads_router
from app.grading.router import router as grading_router
from app.salary.router import router as salary_router

app = FastAPI(
    title="MyLink API",
    version="0.1.0",
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
)


@app.exception_handler(RequestValidationError)
def invalid_request(request: Request, exc: RequestValidationError) -> JSONResponse:
    # FastAPI's default detail is a list; clients expect the same string as in other errors.
    return JSONResponse({"detail": "Проверьте введённые данные"}, status_code=422)


class Health(BaseModel):
    status: str


api = APIRouter(prefix="/api")


@api.get("/health", operation_id="health", tags=["health"])
def health() -> Health:
    return Health(status="ok")


api.include_router(auth.router)
api.include_router(positions.router)
api.include_router(users.router)
api.include_router(feed_router)
api.include_router(studio_router)
api.include_router(uploads_router)
api.include_router(salary_router)
api.include_router(city_router)
api.include_router(grading_router)
app.include_router(api)
