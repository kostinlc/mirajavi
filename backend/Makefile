PYTHON ?= python3.12

.PHONY: lint format test

lint:
	$(PYTHON) -m ruff check src tests
	$(PYTHON) -m black --check src tests
	$(PYTHON) -m mypy src

format:
	$(PYTHON) -m black src tests

test:
	$(PYTHON) -m pytest

# Automatización de entorno y arranque
.PHONY: setup run dev clean-venv install-python

install-python:
	@if command -v brew >/dev/null 2>&1; then \
		echo "Verificando python@3.12..."; \
		if ! /opt/homebrew/bin/python3.12 -V >/dev/null 2>&1 && ! /usr/local/bin/python3.12 -V >/dev/null 2>&1; then \
			echo "Instalando python@3.12 con Homebrew..."; \
			brew install python@3.12; \
		else \
			echo "python3.12 ya está disponible"; \
		fi; \
	else \
		echo "Homebrew no está instalado. Instala Python 3.12 manualmente."; \
		exit 1; \
	fi

setup: install-python
	@arch=$$(arch); \
	if [ "$$arch" = "arm64" ]; then PY312="/opt/homebrew/opt/python@3.12/bin/python3.12"; else PY312="/usr/local/opt/python@3.12/bin/python3.12"; fi; \
	echo "Creando .venv con $$PY312"; \
	$$PY312 -m venv .venv; \
	. .venv/bin/activate && python -m pip install -U pip && python -m pip install -e .

run:
	@. .venv/bin/activate && python -m uvicorn src.main:app --reload --port 8000

dev: setup run

clean-venv:
	rm -rf .venv