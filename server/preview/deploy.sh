#!/bin/zsh
# RHRE Web を「確認用のページ」に出す（本番の GitHub Pages は変えない）。
#   server/preview/deploy.sh
#   → https://rhre-web-preview.pika1013.workers.dev/
# 本番に公開する前に、ここで作者が触って確かめる（OK が出てから main に push する）。
# ・サイトのファイルだけを一時フォルダに写して、Cloudflare Workers（静的なファイルだけ）に出す
# ・写したほうの index.html と en/index.html だけ、検索に出さない印を付け、アクセス数（GoatCounter）を外し、
#   題名に「（確認用）」を付ける（本番のファイルは変えない）
# ・ホーム画面に追加すると「RHRE 開発者用」という別のアプリになる（名前と、赤い帯に「開発者用」のアイコン。
#   アイコンは server/preview/icons。作り直すときは make-icons.swift）
# ・PREVIEW_DEMO=名前 を付けて動かすと、URL に ?demo=名前 を付けなくても、そのお試しが出る
#   （ホーム画面のアプリは URL の ? のあとが消えるため）。例：PREVIEW_DEMO=roomnotice server/preview/deploy.sh
# ・オンライン人数のサーバーは本番の住所からしか受け付けないので、確認用のページでは動かない
# ・みんなで編集は、確認用の部屋のサーバー（rhre-web-room-preview）につなぐ。本番の部屋とは別で、本番の人には見えない
set -e
cd "$(dirname "$0")/../.."

WORK="$(mktemp -d)"
OUT="$WORK/site"
mkdir -p "$OUT"
cp -R index.html sw.js version.json manifest.webmanifest LICENSE js assets data icons samples en "$OUT/"
# 作者からのお知らせ（あるときだけ。js/app.js の checkNotice）
[ -f notice.json ] && cp notice.json "$OUT/"
cp server/preview/icons/*.png "$OUT/icons/"
# 「みんなで編集」は、本番の部屋のサーバーではなく確認用の部屋のサーバー（server/room/wrangler.preview.toml）につなぐ
python3 -I - "$OUT/js/app.js" <<'PY'
import pathlib, sys
p = pathlib.Path(sys.argv[1])
s = p.read_text(encoding='utf-8')
old = "'wss://rhre-web-room.pika1013.workers.dev/ws'"
if s.count(old) != 1:
    sys.exit('app.js の部屋のサーバーの住所を書き換えられませんでした')
p.write_text(s.replace(old, "'wss://rhre-web-room-preview.pika1013.workers.dev/ws'"), encoding='utf-8')
PY

python3 -I - "$OUT" "${PREVIEW_DEMO:-}" <<'PY'
import json, pathlib, re, sys
root = pathlib.Path(sys.argv[1])
demo = sys.argv[2] if len(sys.argv) > 2 else ''
if demo and not re.fullmatch(r'[a-z0-9-]+', demo):
    sys.exit('PREVIEW_DEMO は英小文字・数字・- だけにしてください')
for rel in ('index.html', 'en/index.html'):
    p = root / rel
    s = p.read_text(encoding='utf-8')
    s = re.sub(r'<script>window\.goatcounter[^<]*</script>\s*', '', s)
    s = re.sub(r'<script data-goatcounter[^>]*></script>\s*', '', s)
    s = s.replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">', 1)
    s = re.sub(r'<title>(.*?)</title>', lambda m: f'<title>{m.group(1)}（確認用）</title>', s, count=1)
    # アイコンと manifest は本番と URL を変えて、前に見たときの保存（サービスワーカー・ホーム画面）を使わせない
    s = re.sub(r'(icons/[a-z0-9-]+\.png)\?v=(\d+)', r'\1?v=\2dev', s)
    s = re.sub(r'manifest\.webmanifest\?v=(\d+)', r'manifest.webmanifest?v=\1dev', s)
    if rel == 'index.html':
        s = s.replace('<meta name="apple-mobile-web-app-title" content="RHRE Web">', '<meta name="apple-mobile-web-app-title" content="RHRE 開発者用">', 1)
        if demo:
            s = s.replace('<head>', f'<head>\n<script>window.RHRE_DEMO = "{demo}";</script>', 1)
        if 'RHRE 開発者用' not in s:
            sys.exit('index.html のアプリの名前を直せませんでした')
    if 'goatcounter' in s or 'noindex' not in s:
        sys.exit(f'{rel} をうまく直せませんでした')
    p.write_text(s, encoding='utf-8')
m = root / 'manifest.webmanifest'
j = json.loads(m.read_text(encoding='utf-8'))
j['name'] = 'RHRE Web 開発者用'
j['short_name'] = 'RHRE 開発者用'
for ic in j.get('icons', []):
    ic['src'] = re.sub(r'\?v=(\d+)$', r'?v=\1dev', ic['src'])
m.write_text(json.dumps(j, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
PY

# 写したフォルダの外から出す（wrangler の作業用のフォルダ .wrangler がサイトに混ざらないように）
cd "$WORK"
CI=true wrangler deploy --name rhre-web-preview --assets site --compatibility-date 2025-10-01
rm -rf "$WORK"
echo "確認用のページ：https://rhre-web-preview.pika1013.workers.dev/"
