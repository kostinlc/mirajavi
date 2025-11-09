from __future__ import annotations

from typing import Generic, List, TypeVar

from pydantic import BaseModel, Field


T = TypeVar("T")


class Paginated(BaseModel, Generic[T]):
    """Respuesta paginada uniforme.

    Shape: { page, page_size, total, items: [...] }
    """

    page: int = Field(description="Página actual (>=1)")
    page_size: int = Field(description="Tamaño de página (1–50)")
    total: int = Field(description="Total de elementos disponibles")
    items: List[T] = Field(default_factory=list, description="Elementos de la página")


def clamp_pagination(page: int | None, page_size: int | None) -> tuple[int, int]:
    """Aplica límites seguros en paginación (page>=1, page_size en 1–50)."""
    p = page or 1
    s = page_size or 20
    if p < 1:
        p = 1
    if s < 1:
        s = 1
    if s > 50:
        s = 50
    return p, s


def paginate_list(items: List[T], page: int, page_size: int) -> Paginated[T]:
    total = len(items)
    start = (page - 1) * page_size
    end = start + page_size
    page_items = items[start:end]
    return Paginated[T](page=page, page_size=page_size, total=total, items=page_items)