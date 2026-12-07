#!/bin/bash
# ============================================================
# Script backup Gym Tracker database
# Đặt vào cron: 0 3 * * * /opt/gym-tracker/deploy/backup.sh
# ============================================================
set -euo pipefail

cd "$(dirname "$0")/.."

BACKUP_DIR="${BACKUP_DIR:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-30}"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)

mkdir -p "$BACKUP_DIR"

BACKUP_FILE="$BACKUP_DIR/gym-${TIMESTAMP}.dump"
TEMP_BACKUP=$(mktemp "$BACKUP_DIR/.gym-backup.XXXXXX")
trap 'rm -f "$TEMP_BACKUP"' EXIT

echo "→ Backup database..."
docker compose exec -T postgres sh -c 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$TEMP_BACKUP"
mv "$TEMP_BACKUP" "$BACKUP_FILE"

echo "→ Xoá backup cũ hơn ${KEEP_DAYS} ngày..."
find "$BACKUP_DIR" -name "gym-*.dump" -mtime +"$KEEP_DAYS" -delete 2>/dev/null || true

SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
echo "✓ Backup xong: $BACKUP_FILE ($SIZE)"
