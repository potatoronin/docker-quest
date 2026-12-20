#!/usr/bin/env bash
set -euo pipefail

IMAGE="${IMAGE:-docker-quest}"
NAME="${NAME:-docker-quest}"
PORT="${PORT:-9012}"
DATA_DIR="${DATA_DIR:-$HOME/docker/docker-quest}"

mkdir -p "$DATA_DIR"

echo "Building ${IMAGE} (PORT=${PORT})..."
docker build --build-arg "PORT=${PORT}" -t "$IMAGE" .

echo "Removing existing container ${NAME} (if any)..."
docker rm -f "$NAME" >/dev/null 2>&1 || true

echo "Starting ${NAME} on port ${PORT}..."
docker run -d \
  --restart=always --memory=256m \
  --name "$NAME" -p "${PORT}:${PORT}" \
  -e "PORT=${PORT}" \
  -v /var/run/docker.sock:/var/run/docker.sock:ro \
  -v "${DATA_DIR}:/app/data" \
  "$IMAGE"

echo "Done! Docker Quest is running at http://localhost:${PORT}"
