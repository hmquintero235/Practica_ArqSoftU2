from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from config.database import obtener_db
from schemas.producto import ProductoCreate, ProductoUpdate, ProductoResponse
from controllers import producto_controller
from middlewares.auth import verificar_token, permitir_roles

# Todas las rutas de productos necesitan un token válido
router = APIRouter(
    prefix="/productos",
    tags=["producto"],
    dependencies=[Depends(verificar_token)]
)

solo_admin = [Depends(permitir_roles("ADMINISTRADOR"))]

# Rutas de colección sin barra final (redirect_slashes=False)
@router.get("", response_model=list[ProductoResponse])
def listar_productos(db:Session = Depends(obtener_db)):
    return producto_controller.obtener_productos(db)

@router.get("/{codigo}", response_model=ProductoResponse)
def buscar_producto(codigo: int, db: Session = Depends(obtener_db)):
    producto = producto_controller.obtener_productos_id(db, codigo)

    if producto is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    return producto

@router.post("", response_model=ProductoResponse, status_code=201, dependencies=solo_admin)
def registrar_producto(datos: ProductoCreate, db: Session = Depends(obtener_db)):
    return producto_controller.crear_producto(db, datos)


@router.put("/{codigo}", response_model=ProductoResponse, dependencies=solo_admin)
def modificar_producto(codigo: int, datos: ProductoCreate, db: Session = Depends(obtener_db)):
    producto = producto_controller.actualizar_producto(db, codigo, datos)

    if producto is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    return producto


@router.patch("/{codigo}", response_model=ProductoResponse, dependencies=solo_admin)
def modificar_producto_parcial(codigo: int, datos: ProductoUpdate, db: Session = Depends(obtener_db)):
    if not datos.model_dump(exclude_unset=True):
        raise HTTPException(status_code=400, detail="Envía un campo para actualizar")

    producto = producto_controller.actualizar_producto_parcial(db, codigo, datos)

    if producto is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    return producto


@router.delete("/{codigo}", dependencies=solo_admin)
def borrar_producto(codigo: int, db: Session = Depends(obtener_db)):
    producto = producto_controller.eliminar_producto(db, codigo)

    if producto is None:
        raise HTTPException(status_code=404, detail="Producto no encontrado")

    return {"mensaje": "Producto eliminado correctamente"}
