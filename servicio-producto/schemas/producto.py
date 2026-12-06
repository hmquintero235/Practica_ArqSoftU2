from pydantic import BaseModel, ConfigDict, Field, field_validator


def limpiar_texto(valor: str) -> str:
    valor = valor.strip()
    if "<" in valor or ">" in valor:
        raise ValueError("No se permiten los caracteres < o >")
    return valor


class ProductoCreate(BaseModel):
    # extra="forbid": rechaza campos que no existen en el producto
    model_config = ConfigDict(extra="forbid")

    nombre: str = Field(min_length=2, max_length=20)
    descripcion: str = Field(min_length=3, max_length=100)
    precio: float = Field(ge=0, le=1_000_000, description="No se permiten precios negativos")
    stock: int = Field(ge=0, le=1_000_000, description="El stock no puede ser negativo")

    _limpiar = field_validator("nombre", "descripcion", mode="before")(
        lambda valor: limpiar_texto(valor) if isinstance(valor, str) else valor
    )


class ProductoUpdate(BaseModel):
    # PATCH: todos los campos son opcionales, solo se actualiza lo que llegue
    model_config = ConfigDict(extra="forbid")

    nombre: str | None = Field(default=None, min_length=2, max_length=20)
    descripcion: str | None = Field(default=None, min_length=3, max_length=100)
    precio: float | None = Field(default=None, ge=0, le=1_000_000)
    stock: int | None = Field(default=None, ge=0, le=1_000_000)

    _limpiar = field_validator("nombre", "descripcion", mode="before")(
        lambda valor: limpiar_texto(valor) if isinstance(valor, str) else valor
    )


class ProductoResponse(BaseModel):
    codigo: int
    nombre: str
    descripcion: str | None = None
    precio: float
    stock: int
    model_config = ConfigDict(from_attributes=True)
