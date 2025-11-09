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