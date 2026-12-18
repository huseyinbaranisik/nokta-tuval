#!/bin/sh
# tools/figurler.html içindeki figürleri docs/<ad>.png olarak çizer (Microsoft Edge, ekransız mod).
#
# Kullanım (proje kökünden):
#   sh <skill>/scripts/figurler.sh                      # varsayılan figürler
#   sh <skill>/scripts/figurler.sh hero:1800,900 test:1600,560
#
# docs/kaynak/test.txt varsa önce docs/kaynak/test.js'e çevrilir (file:// adresinde fetch çalışmıyor).

EDGE="${EDGE:-/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe}"
KOK="$(pwd -W 2>/dev/null)"; [ -n "$KOK" ] || KOK="$(pwd)"   # Git Bash'te Windows yolu: C:/...
SAYFA="file:///$KOK/tools/figurler.html"
PROFIL="$(mktemp -d)"

if [ ! -f "tools/figurler.html" ]; then echo "tools/figurler.html yok. Şablonu kopyala: assets/figurler.html"; exit 1; fi
mkdir -p docs

if [ -f docs/kaynak/test.txt ]; then
  node -e 'const fs=require("fs");fs.writeFileSync("docs/kaynak/test.js","window.TEST_CIKTISI = "+JSON.stringify(fs.readFileSync("docs/kaynak/test.txt","utf8"))+";\n")'
fi

[ $# -gt 0 ] || set -- hero:1800,900 ekranlar:1600,540 koyu:1600,540 telefon:1600,900 test:1600,560

for arg in "$@"; do
  ad="${arg%%:*}"; boyut="${arg#*:}"
  "$EDGE" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$PROFIL" --allow-file-access-from-files \
    --window-size="$boyut" --screenshot="$KOK/docs/$ad.png" "$SAYFA#$ad" 2>/dev/null
  boyut_kb=$(( $(wc -c < "docs/$ad.png" 2>/dev/null || echo 0) / 1024 ))
  if [ "$boyut_kb" -lt 15 ]; then echo "UYARI  docs/$ad.png çok küçük (${boyut_kb} KB): figür boş olabilir, aç ve bak"; else echo "tamam  docs/$ad.png (${boyut_kb} KB)"; fi
done
rm -rf "$PROFIL"
