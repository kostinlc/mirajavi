from __future__ import annotations

import hashlib
import math
from datetime import datetime
from typing import Any, Dict, Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from ..deps import get_current_user, CurrentUser
from ...core.config import settings
from ...core.logging import request_log


router = APIRouter(prefix="/ai", tags=["ai"])


# In-memory cache y presupuesto diario por empresa
DAILY_CACHE: Dict[str, Dict[str, Dict[str, Dict[str, Any]]]] = {}
DAILY_SPEND_CLP: Dict[str, Dict[str, int]] = {}


class ChatBody(BaseModel):
    prompt: str = Field(..., description="Texto del usuario")
    want_premium: bool = Field(default=False, description="Si se solicita modelo premium")
    tools: Optional[list[str]] = Field(default=None, description="Herramientas declaradas (no ejecutadas en MVP)")


class ChatResponse(BaseModel):
    answer: str
    mode_used: str
    tools_used: list[str]
    cost_estimate_clp: int
    cached: bool
    explanation: str


class AiMetrics(BaseModel):
    user_day_limit_clp: int
    company_month_limit_clp: int
    company_spent_today_clp: int
    company_spent_month_clp: int


def _today_str() -> str:
    return datetime.utcnow().strftime("%Y-%m-%d")


def _hash_prompt(prompt: str) -> str:
    return hashlib.sha256(prompt.strip().lower().encode("utf-8")).hexdigest()[:24]


def _estimated_tokens(text: str) -> int:
    # Aproximación rápida: ~4 chars/token
    return max(1, int(math.ceil(len(text) / 4)))


def _cost_estimate_clp(model: str, prompt_tokens: int, completion_tokens: int) -> int:
    per_1k = settings.AI_CHEAP_COST_PER_1K_TOKENS_CLP if model == settings.AI_CHEAP_MODEL else settings.AI_PREMIUM_COST_PER_1K_TOKENS_CLP
    total_tokens = prompt_tokens + completion_tokens
    return int(math.ceil(total_tokens / 1000 * per_1k))


def _is_structured_operational(prompt: str) -> bool:
    p = prompt.lower()
    heuristics = ["plan:", "checklist", "steps:", "json", "table", "schema", "bullet"]
    return any(h in p for h in heuristics)


@router.get(
    "/metrics",
    response_model=AiMetrics,
    summary="Métricas y límites de IA (hoy/mes)",
    description=(
        "Entrega límites configurados (usuario/día, empresa/mes) y gasto acumulado "
        "de la empresa (hoy y mes) a partir del store en memoria."
    ),
)
def metrics(current: CurrentUser = Depends(get_current_user)) -> AiMetrics:
    # Extraer gasto por día de la empresa
    company_map = DAILY_SPEND_CLP.get(current.company_id, {})
    today = _today_str()
    spent_today = int(company_map.get(today) or 0)

    # Sumar días del mes actual
    # Guardamos los keys como YYYY-MM-DD, así que filtramos por prefijo YYYY-MM-
    now = datetime.utcnow()
    month_prefix = now.strftime("%Y-%m-")
    spent_month = sum(int(v or 0) for k, v in company_map.items() if k.startswith(month_prefix))

    return AiMetrics(
        user_day_limit_clp=int(settings.AI_MAX_COST_PER_USER_DAY_CLP),
        company_month_limit_clp=int(settings.AI_MAX_COST_PER_COMPANY_MONTH_CLP),
        company_spent_today_clp=spent_today,
        company_spent_month_clp=spent_month,
    )


async def _call_openai_chat(model: str, prompt: str) -> tuple[str, int, int]:
    if not settings.OPENAI_API_KEY:
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY not configured")
    headers = {
        "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": "You are a helpful assistant. Be concise and safe."},
            {"role": "user", "content": prompt},
        ],
    }
    async with httpx.AsyncClient(timeout=20) as client:
        resp = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=payload)
    if resp.status_code != 200:
        # Traducir errores a 4xx/5xx coherentes
        if resp.status_code in (401, 403):
            raise HTTPException(status_code=401, detail="AI provider unauthorized")
        if resp.status_code == 429:
            raise HTTPException(status_code=429, detail="AI provider rate limited")
        raise HTTPException(status_code=502, detail=f"AI provider error: {resp.status_code}")
    data = resp.json()
    answer = data.get("choices", [{}])[0].get("message", {}).get("content", "")
    usage = data.get("usage") or {}
    prompt_tokens = int(usage.get("prompt_tokens") or _estimated_tokens(prompt))
    completion_tokens = int(usage.get("completion_tokens") or _estimated_tokens(answer))
    return answer, prompt_tokens, completion_tokens


@router.post(
    "/chat",
    response_model=ChatResponse,
    summary="Chat IA con orquestación y guardrails",
    description=(
        "Orquestador de IA que conecta a OpenAI u otro proveedor configurado. "
        "Aplica guardrails: detección de prompts operativos/estructurados (forzar modo standard), "
        "caché diaria por company_id + prompt_hash, y control de presupuesto diario. "
        "Siempre responde con formato uniforme."
    ),
    responses={
        200: {
            "description": "Respuesta exitosa",
            "content": {
                "application/json": {
                    "example": {
                        "answer": "Aquí tienes un resumen conciso...",
                        "mode_used": "standard",
                        "tools_used": [],
                        "cost_estimate_clp": 25,
                        "cached": False,
                        "explanation": "real provider response",
                    }
                }
            },
        },
        401: {"description": "No autorizado contra proveedor"},
        429: {"description": "Rate limit proveedor"},
        502: {"description": "Error del proveedor"},
    },
)
async def chat(body: ChatBody, current: CurrentUser = Depends(get_current_user)) -> ChatResponse:
    # Detección: si es operativo/estructurado, forzar standard
    force_standard = _is_structured_operational(body.prompt)
    want_premium = body.want_premium and not force_standard

    # Caché por día/empresa/prompt
    today = _today_str()
    company_cache = DAILY_CACHE.setdefault(current.company_id, {}).setdefault(today, {})
    key = f"{_hash_prompt(body.prompt)}|{'premium' if want_premium else 'standard'}"
    cached_entry = company_cache.get(key)
    if cached_entry:
        request_log("ai_run", company_id=current.company_id, user_id=current.id, model=cached_entry["model"], mode_used=cached_entry["mode"], tokens_total=cached_entry.get("tokens_total", 0), cost_estimate_clp=0, cached=True)
        return ChatResponse(
            answer=cached_entry["answer"],
            mode_used=cached_entry["mode"],
            tools_used=body.tools or [],
            cost_estimate_clp=0,
            cached=True,
            explanation="cached daily result",
        )

    # Presupuesto diario (MVP in-memory)
    spend_map = DAILY_SPEND_CLP.setdefault(current.company_id, {})
    spent = spend_map.get(today, 0)

    model = settings.AI_PREMIUM_MODEL if want_premium else settings.AI_CHEAP_MODEL

    # Estimar costo previo para decidir si se permite premium
    pre_prompt_tokens = _estimated_tokens(body.prompt)
    pre_completion_tokens = 300  # presupuesto aproximado
    pre_cost = _cost_estimate_clp(model, pre_prompt_tokens, pre_completion_tokens)
    max_daily = settings.AI_MAX_COST_PER_USER_DAY_CLP
    if want_premium and (spent + pre_cost) > max_daily:
        model = settings.AI_CHEAP_MODEL
        want_premium = False
        force_standard = True

    # Llamada real al proveedor
    answer, prompt_tokens, completion_tokens = await _call_openai_chat(model, body.prompt)

    cost_clp = _cost_estimate_clp(model, prompt_tokens, completion_tokens)
    spend_map[today] = spent + cost_clp

    mode_used = "premium" if (not force_standard and model == settings.AI_PREMIUM_MODEL) else "standard"

    # Guardar en caché
    tokens_total = prompt_tokens + completion_tokens
    company_cache[key] = {"answer": answer, "model": model, "mode": mode_used, "tokens_total": tokens_total}

    # Log de ejecución
    request_log(
        "ai_run",
        company_id=current.company_id,
        user_id=current.id,
        model=model,
        mode_used=mode_used,
        tokens_total=tokens_total,
        cost_estimate_clp=cost_clp,
        cached=False,
    )

    return ChatResponse(
        answer=answer,
        mode_used=mode_used,
        tools_used=body.tools or [],
        cost_estimate_clp=cost_clp,
        cached=False,
        explanation="real provider response",
    )