from fastapi import FastAPI
from pydantic import BaseModel

from app.errors import add_error_handlers
from app.salary.router import router as salary_router

app = FastAPI(
    title="MyLink Salary API",
    description="Hackathon demo: no real money moves and no real card is issued.",
    version="0.1.0",
)
add_error_handlers(app)


class Health(BaseModel):
    status: str


@app.get("/health", tags=["health"])
async def health() -> Health:
    return Health(status="ok")


app.include_router(salary_router, prefix="/api/v1")
