from math import ceil
from typing import TypeVar, Generic
from pydantic import BaseModel, Field

T = TypeVar("T")

KITSU_PAGE_SIZE = 20


class KitsuPaginationParams(BaseModel):
    page: int = Field(default=1, ge=1)

    def to_kitsu_query_params(self):
        return {"page[number]": self.page, "page[size]": KITSU_PAGE_SIZE}


class KitsuPagination(BaseModel):
    page: int
    total_pages: int
    total_results: int
    has_more: bool

    @classmethod
    def build(cls, page: int, total_results: int) -> "KitsuPagination":
        total_pages = ceil(total_results / KITSU_PAGE_SIZE)
        return cls(
            page=page,
            total_pages=total_pages,
            total_results=total_results,
            has_more=page < total_pages,
        )


class KitsuPage(BaseModel, Generic[T]):
    data: list[T]
    pagination: KitsuPagination
