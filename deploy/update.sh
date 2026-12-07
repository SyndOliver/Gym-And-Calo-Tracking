#!/bin/bash
# ============================================================
# Script cập nhật Gym Tracker lên phiên bản mới nhất
# Đặt tại /opt/gym-tracker/update.sh, chmod +x rồi chạy
# ============================================================
set -euo pipefail

cd "$(dirname "$0")/.."

echo "→ Pull code mới..."
git pull --ff-only

echo "→ Backup database trước khi update..."
bash deploy/backup.sh

echo "→ Build & deploy phiên bản mới..."
docker compose up -d --build

echo "→ Dọn image cũ..."
docker image prune -f

echo "✓ Update hoàn thành!"
docker compose ps
