from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import auth, bookings, health, rides, routing, users
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description=(
        "REST API for CoVoitCampus — university inter-municipality student carpooling. "
        "Features atomic seat reservation, two-hour driver schedule conflict prevention, "
        "Front Seat Comfort (+25%) backend pricing, and OSRM/OpenStreetMap routing."
    ),
    root_path=settings.api_root_path,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    first_err = exc.errors()[0] if exc.errors() else {}
    field = ".".join(str(loc) for loc in first_err.get("loc", []) if loc != "body")
    msg = first_err.get("msg", "Invalid input.")
    human_msg = f"{field}: {msg}" if field else msg
    return JSONResponse(
        status_code=422,  # Unprocessable Content (constant renamed across Starlette versions)
        content={
            "detail": {
                "code": "validation_error",
                "message": human_msg,
                "errors": [
                    {
                        "field": ".".join(str(loc) for loc in err.get("loc", [])),
                        "message": err.get("msg", "Invalid value"),
                    }
                    for err in exc.errors()
                ],
            }
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    if settings.debug:
        raise exc
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "detail": {
                "code": "internal_server_error",
                "message": "An unexpected error occurred. Please try again.",
            }
        },
    )


app.include_router(health.router)
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(rides.router)
app.include_router(bookings.router)
app.include_router(routing.router)
