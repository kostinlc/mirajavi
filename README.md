# Mindlytics_Prod

## MindLytics Monorepo

MindLytics es un producto SaaS con módulos de CRM, Teletrabajo/Signals y Chat IA. Este repositorio es un monorepo que organiza el código y la documentación del proyecto.

## Estructura

```
mindlytics/
  backend/    # FastAPI
  frontend/   # React + Vite + TypeScript
  docs/       # documentación del producto
  infra/      # IaC / scripts de despliegue (placeholder)
  .editorconfig
  .gitignore
  README.md
  LICENSE
```

Por ahora no se incluyen features ni lógica de negocio; solo el scaffolding y archivos base necesarios para iniciar el proyecto sin warnings en VS Code.

## Objetivo del proyecto
- CRM: gestión de clientes y oportunidades.
- Teletrabajo/Signals: indicadores y señales de productividad.
- Chat IA: asistencia conversacional e integración con flujos de trabajo.

## Notas
- `.editorconfig` define indentación de 2 espacios, UTF-8, LF y `insert_final_newline=true`.
- `.gitignore` cubre Python, Node, venvs, archivos `.env*`, coverage, y build/dist.

## Tooling y calidad

### Backend
- Lint: `ruff`, `black`, `mypy` (configurados en `pyproject.toml`).
- Tests: `pytest` con smoke test de `/health`.
- Makefile:
  - `make lint` → ruff + black --check + mypy
  - `make format` → black
  - `make test` → pytest

Setup rápido:
```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -e .[dev]
make lint && make test
```

### Frontend
- Lint: `eslint` + `@typescript-eslint`
- Format: `prettier`
- Tests: `vitest` + `@testing-library/react`

Comandos:
```bash
cd frontend
pnpm install
pnpm lint
pnpm format
pnpm test
```

### Pre-commit (repo raíz)
- Configurado en `.pre-commit-config.yaml` con hooks: `ruff`, `black`, `mypy`, `trailing-whitespace`.
- Activar e integrar:
```bash
pip install pre-commit
pre-commit install
pre-commit run --all-files
```
