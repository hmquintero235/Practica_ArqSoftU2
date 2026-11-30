from fastapi import FastAPI

from config.database import engine, Base
from router.productor_router import router as producto_router

app = FastAPI(
    title="Servicio Producto",
    description="Servicio desarrollado en Clases de Arquitectura de Software",
    version="1.0.0",
    redirect_slashes=False,
    docs_url="/api/productos/docs",
    openapi_url="/api/productos/openapi.json"
)

Base.metadata.create_all(bind=engine)

app.include_router(producto_router, prefix="/api")

@app.get("/")
def inicio():
    return {"mensaje": "Servicio producto ejecutandose"}