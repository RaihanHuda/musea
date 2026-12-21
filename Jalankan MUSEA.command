#!/bin/sh
set -eu
cd "$(dirname "$0")"
PORT=${PORT:-8787}
PHP_BIN=${PHP_BIN:-$(command -v php || true)}
for executable in /Applications/MAMP/bin/php/php8.3.*/bin/php /Applications/MAMP/bin/php/php8.*/bin/php /Applications/XAMPP/xamppfiles/bin/php; do
  if [ -z "$PHP_BIN" ] && [ -x "$executable" ]; then PHP_BIN=$executable; fi
done
if [ -z "$PHP_BIN" ] || ! "$PHP_BIN" -r 'exit(PHP_VERSION_ID>=80200 && extension_loaded("pdo_sqlite") && extension_loaded("gd") && extension_loaded("mbstring") ? 0:1);'; then
  echo "Perlu PHP 8.2+, pdo_sqlite, mbstring, dan GD. Lihat README.md."
  exit 1
fi
export MUSEA_DEMO=1
url="http://127.0.0.1:$PORT"
printf 'MUSEA berjalan di %s\nTekan Ctrl+C untuk berhenti.\n' "$url"
if [ "$(uname)" = "Darwin" ] && [ -z "${MUSEA_NO_OPEN:-}" ]; then
 (sleep 1; open "$url") &
fi
exec "$PHP_BIN" -d display_errors=0 -d "upload_tmp_dir=${TMPDIR:-/tmp}" -d upload_max_filesize=7M -d post_max_size=8M -S "127.0.0.1:$PORT" -t public
