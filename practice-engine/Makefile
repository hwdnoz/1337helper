.PHONY: local build test

PYTHON := backend-python/venv/bin/python
export PRACTICE_TRACK ?= system-design
PACKAGES := backend-python/venv/.installed

local: build
	@echo "$(PRACTICE_TRACK) · http://127.0.0.1:3201 · Ctrl+C to stop"
	@exec $(PYTHON) backend-python/app.py

$(PACKAGES): backend-python/requirements.txt
	@test -x $(PYTHON) || python3 -m venv backend-python/venv
	@$(PYTHON) -m pip install -q -r $<
	@touch $@

frontend/node_modules/.installed: frontend/package-lock.json frontend/package.json
	@npm --prefix frontend ci --no-audit --no-fund
	@touch $@

build: $(PACKAGES) frontend/node_modules/.installed
	@npm --prefix frontend run build

test: build
	@$(PYTHON) -m unittest discover -s backend-python -v
