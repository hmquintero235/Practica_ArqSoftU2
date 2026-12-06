from fastapi import FastAPI

from config.database import engine, Base
from router.productor_router import router as producto_router
import os
ENVIROMENTT = os.getenv("ENVIRONMENT","production")
ENABLE_DOCS =  ENVIROMENTT == "development"

app = FastAPI(
    title="Servicio Producto",
    description="Servicio desarrollado en Clases de Arquitectura de Software",
    version="1.0.0",
    redirect_slashes=False,
    docs_url="/docs" if ENABLE_DOCS else None,
    openapi_url="/openapi.json" if ENABLE_DOCS else None,
    redoc_url="/redoc" if ENABLE_DOCS else None,
    swagger_ui_parameters={
        "url":"/openapi/producto.json"
    }

)

Base.metadata.create_all(bind=engine)

app.include_router(producto_router, prefix="/api")

@app.get("/")
def inicio():
    return {"mensaje": "Servicio producto ejecutandose"}
