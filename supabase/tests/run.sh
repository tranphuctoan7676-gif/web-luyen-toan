#!/usr/bin/env bash
# Chạy toàn bộ migration + test trên Postgres 16 tạm (giả lập auth của Supabase).
# Cần: Postgres 16 cài ở /usr/lib/postgresql/16, chạy bằng root (dùng user postgres).
set -euo pipefail
BIN=/usr/lib/postgresql/16/bin
DIR=$(mktemp -d /tmp/pgtest.XXXX); chown postgres "$DIR"
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
PORT=5499
su postgres -c "$BIN/initdb -D $DIR/data -A trust >/dev/null && $BIN/pg_ctl -D $DIR/data -o '-p $PORT -k /tmp' -l $DIR/log start >/dev/null"
trap "su postgres -c '$BIN/pg_ctl -D $DIR/data stop -m fast' >/dev/null; rm -rf $DIR" EXIT
sleep 2
P="psql -h /tmp -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -t -A"
$P -f "$ROOT/supabase/tests/00_fake_supabase.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do $P -f "$f"; echo "migration ok: $(basename "$f")"; done
$P -f "$ROOT/supabase/tests/10_checks.sql"
echo "TẤT CẢ TEST QUA"
