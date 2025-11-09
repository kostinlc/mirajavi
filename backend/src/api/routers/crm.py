from __future__ import annotations

import asyncio
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from ..deps import get_current_user, CurrentUser
from ..schemas.pagination import Paginated, clamp_pagination, paginate_list
from ...core.logging import request_log
from pydantic import BaseModel, Field


router = APIRouter(prefix="/crm", tags=["crm"])


# ---- Modelos ----
class CRMProject(BaseModel):
    external_id: str
    name: str
    status: str


class CRMTask(BaseModel):
    id: str
    project_external_id: str
    title: str
    state: str


# ---- Fuente de datos (MVP in-memory) ----
def _fake_project(external_id: str) -> CRMProject:
    return CRMProject(external_id=external_id, name=f"Project {external_id}", status="active")


def _fake_tasks(project_external_id: str) -> List[CRMTask]:
    return [
        CRMTask(id=f"t-{i}", project_external_id=project_external_id, title=f"Task {i}", state="open")
        for i in range(1, 37)
    ]


# ---- Backoff simple ante rate limit (simulado) ----
async def _with_backoff(call, max_attempts: int = 3) -> any:
    delay = 0.25
    for attempt in range(1, max_attempts + 1):
        try:
            return await call()
        except HTTPException as e:
            if e.status_code == 429 and attempt < max_attempts:
                await asyncio.sleep(delay)
                delay *= 2
                continue
            raise


@router.get(
    "/projects/{external_id}",
    response_model=Paginated[CRMProject],
    summary="Obtiene proyecto por external_id en shape paginado",
    openapi_extra={
        "responses": {
            200: {
                "description": "Respuesta paginada uniforme",
                "content": {
                    "application/json": {
                        "example": {
                            "page": 1,
                            "page_size": 20,
                            "total": 1,
                            "items": [
                                {
                                    "external_id": "proj-123",
                                    "name": "Project 123",
                                    "status": "active",
                                }
                            ],
                        }
                    }
                },
            }
        }
    },
)
async def get_project(
    external_id: str,
    page: int | None = Query(default=1, ge=1),
    page_size: int | None = Query(default=20, ge=1, le=50),
    simulate_rate_limit: bool = Query(default=False, description="Simula 429 para verificar backoff"),
    current: CurrentUser = Depends(get_current_user),
) -> Paginated[CRMProject]:
    p, s = clamp_pagination(page, page_size)

    async def _call():
        # Simulación: lanzar 429 una vez si se solicita
        if simulate_rate_limit:
            raise HTTPException(status_code=429, detail="CRM rate limited")
        proj = _fake_project(external_id)
        return paginate_list([proj], p, s)

    res: Paginated[CRMProject] = await _with_backoff(_call)

    request_log(
        "sync_job_log",
        job_type="crm_project",
        company_id=current.company_id,
        page=res.page,
        page_size=res.page_size,
        total=res.total,
    )
    return res


@router.get(
    "/tasks",
    response_model=Paginated[CRMTask],
    summary="Lista tareas del proyecto en shape paginado",
    openapi_extra={
        "responses": {
            200: {
                "description": "Respuesta paginada uniforme",
                "content": {
                    "application/json": {
                        "example": {
                            "page": 1,
                            "page_size": 20,
                            "total": 36,
                            "items": [
                                {
                                    "id": "t-1",
                                    "project_external_id": "proj-123",
                                    "title": "Task 1",
                                    "state": "open",
                                }
                            ],
                        }
                    }
                },
            }
        }
    },
)
async def get_tasks(
    project: str = Query(..., description="external_id del proyecto"),
    page: int | None = Query(default=1, ge=1),
    page_size: int | None = Query(default=20, ge=1, le=50),
    simulate_rate_limit: bool = Query(default=False, description="Simula 429 para verificar backoff"),
    current: CurrentUser = Depends(get_current_user),
) -> Paginated[CRMTask]:
    p, s = clamp_pagination(page, page_size)

    async def _call():
        if simulate_rate_limit:
            raise HTTPException(status_code=429, detail="CRM rate limited")
        tasks = _fake_tasks(project)
        return paginate_list(tasks, p, s)

    res: Paginated[CRMTask] = await _with_backoff(_call)

    request_log(
        "sync_job_log",
        job_type="crm_tasks",
        company_id=current.company_id,
        page=res.page,
        page_size=res.page_size,
        total=res.total,
    )
    return res