#!/bin/zsh
# RHRE Web を「確認用のページ」に出す（本番の GitHub Pages は変えない）。
#   server/preview/deploy.sh
#   → https://rhre-web-preview.pika1013.workers.dev/
# 本番に公開する前に、ここで作者が触って確かめる（OK が出てから main に push する）。
# ・サイトのファイルだけを一時フォルダに写して、Cloudflare Workers（静的なファイルだけ）に出す
# ・写したほうの index.html と en/index.html だけ、検索に出さない印を付け、アクセス数（GoatCounter）を外し、
#   題名に「（確認用）」を付ける（本番のファイルは変えない）
# ・オンライン人数と、みんなで編集のサーバーは本番の住所からしか受け付けないので、確認用のページでは動かない
set -e
cd "$(dirname "$0")/../.."

WORK="$(mktemp -d)"
OUT="$WORK/site"
mkdir -p "$OUT"
cp -R index.html sw.js version.json manifest.webmanifest LICENSE js assets data icons samples en "$OUT/"

python3 -I - "$OUT" <<'PY'
import pathlib, re, sys
root = pathlib.Path(sys.argv[1])
for rel in ('index.html', 'en/index.html'):
    p = root / rel
    s = p.read_text(encoding='utf-8')
    s = re.sub(r'<script>window\.goatcounter[^<]*</script>\s*', '', s)
    s = re.sub(r'<script data-goatcounter[^>]*></script>\s*', '', s)
    s = s.replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">', 1)
    s = re.sub(r'<title>(.*?)</title>', lambda m: f'<title>{m.group(1)}（確認用）</title>', s, count=1)
    if 'goatcounter' in s or 'noindex' not in s:
        sys.exit(f'{rel} をうまく直せませんでした')
    p.write_text(s, encoding='utf-8')
PY

# 写したフォルダの外から出す（wrangler の作業用のフォルダ .wrangler がサイトに混ざらないように）
cd "$WORK"
CI=true wrangler deploy --name rhre-web-preview --assets site --compatibility-date 2025-10-01
rm -rf "$WORK"
echo "確認用のページ：https://rhre-web-preview.pika1013.workers.dev/"
