.PHONY: help practice local local-v1 local-v2 local-stop up down logs test test-live build system-design machine-learning fde test-practice test-system-design

.DEFAULT_GOAL := help

# Load .env file if it exists
-include .env
export

V1 := v1-code-runner
V2 := v2-coding-interview-practice
APP := $(V2)

help:
	@echo "Available commands:"
	@echo ""
	@echo "Local Development:"
	@echo "  make practice       - Launch all four paths (open http://localhost:3101)"
	@echo "  make local          - Start V2 · Coding Interview Practice (default)"
	@echo "  make local-v2       - Start V2 · Coding Interview Practice"
	@echo "  make local-v1       - Start V1 · Code Runner (original)"
	@echo "  make system-design  - Start System Design Practice on port 3201"
	@echo "  make machine-learning - Start ML Engineering Practice on port 3201"
	@echo "  make fde            - Start Forward Deployed Engineering on port 3201"
	@echo "  make test-practice  - Check all three interview tracks and build the UI"
	@echo "  make local-stop     - Stop local processes"
	@echo "  make build          - Build the V2 frontend"
	@echo "  make test           - Run API and practice tests"
	@echo "  make test-live      - Smoke test a running local backend"
	@echo ""
	@echo "Docker Compose (V2):"
	@echo "  make up             - Start services with docker-compose (detached)"
	@echo "  make down           - Stop and remove docker-compose services"
	@echo "  make logs           - Follow docker-compose logs"

# Keep independent launch targets for people working on just one frontend.
practice:
	@echo "Interview Practice · http://localhost:3101 · Ctrl+C to stop"
	@if curl -fs --max-time 2 http://localhost:3101/ | grep -q 'Coding Interview Practice' && curl -fs --max-time 2 http://localhost:3102/health >/dev/null; then \
	  echo "Reusing the running coding app."; coding=running; \
	fi; \
	if curl -fs --max-time 2 http://127.0.0.1:3201/api/patterns | grep -q 'machine-learning'; then \
	  echo "Reusing the running practice engine."; \
	  if [ "$$coding" = running ]; then exit 0; fi; \
	else \
	  if lsof -nP -iTCP:3201 -sTCP:LISTEN; then echo "Port 3201 is busy."; exit 1; fi; \
	  $(MAKE) -C practice-engine build || exit 1; \
	  (cd practice-engine && exec backend-python/venv/bin/python backend-python/app.py) & engine_pid=$$!; \
	  trap 'kill $$engine_pid 2>/dev/null || true' EXIT; \
	fi; \
	if [ "$$coding" = running ]; then wait $$engine_pid; else $(MAKE) local; fi

local-v1: APP := $(V1)
local-v1: EXTRA_IMPORT := , sklearn
local local-v1 local-v2:
	@if lsof -nP -iTCP:3101 -iTCP:3102 -sTCP:LISTEN; then \
	  echo "Ports 3101 or 3102 are already in use. Check the processes above before restarting."; \
	  exit 1; \
	fi
	@echo "Starting $(APP)..."
	@test -x $(APP)/backend-python/venv/bin/python || python3 -m venv $(APP)/backend-python/venv
	@cd $(APP)/backend-python && (./venv/bin/python -c "import flask, google.genai, chromadb, llama_index.core$(EXTRA_IMPORT)" 2>/dev/null || ./venv/bin/python -m pip install -r requirements.txt)
	@test -x $(APP)/frontend/node_modules/.bin/vite && test $(APP)/frontend/node_modules/.package-lock.json -nt $(APP)/frontend/package-lock.json || npm --prefix $(APP)/frontend ci
	@(cd $(APP)/backend-python && exec ./venv/bin/python -m flask --app app run --debug --host 127.0.0.1 --port 3102) & backend_pid=$$!; \
	 trap 'kill $$backend_pid 2>/dev/null || true' EXIT INT TERM; \
	 cd $(APP)/frontend && npm run dev -- --host 127.0.0.1 --strictPort

local-stop:
	@echo "Stopping local services..."
	@lsof -tiTCP:3101 -iTCP:3102 -sTCP:LISTEN | xargs kill 2>/dev/null || true
	@echo "✓ Stopped: Flask backend and Frontend"

up:
	@docker compose up -d

down:
	@docker compose down

logs:
	@docker compose logs -f

build:
	@npm --prefix $(V2)/frontend run build

test:
	@cd $(V2)/backend-python && ./venv/bin/python -m pytest tests/test_api.py -q

test-live:
	@bash $(V2)/backend-python/tests/test_api.sh http://localhost:3102

system-design machine-learning fde:
	@$(MAKE) -C practice-engine local PRACTICE_TRACK=$@

test-practice test-system-design:
	@$(MAKE) -C practice-engine test
