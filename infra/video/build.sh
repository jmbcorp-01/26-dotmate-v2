#!/usr/bin/env bash
# dotmate-video Lambda 묶음 만들기 (Python 3.12, x86_64)
# 사용: ASSETS=/mnt/project-files/youtube-daily/assets ./build.sh  → /tmp/dotmate-video.zip
# assets: Pretendard-{Bold,ExtraBold,Medium}.ttf, music/{분위기}-{번호}.mp3, demo/{이름}.mp4+json(tools/record-demos.cjs), logo.png
# 용량이 커서(약 60MB) S3 dotmate-admin-web/_deploy-tmp/ 에 올린 뒤 UpdateFunctionCode(S3)로 바꿉니다.
set -euo pipefail
cd "$(dirname "$0")"
ASSETS="${ASSETS:?ASSETS 폴더를 지정해 주세요}"
B=$(mktemp -d)
pip install -q --target "$B" --platform manylinux2014_x86_64 --implementation cp --python-version 3.12 --only-binary=:all: pillow imageio-ffmpeg
rm -rf "$B"/bin "$B"/*.dist-info/RECORD
cp handler.py render.py "$B"/
mkdir -p "$B"/assets && cp -r "$ASSETS"/*.ttf "$ASSETS"/music "$ASSETS"/demo "$ASSETS"/logo.png "$B"/assets/
chmod +x "$B"/imageio_ffmpeg/binaries/* || true
rm -f /tmp/dotmate-video.zip && (cd "$B" && zip -qr9 /tmp/dotmate-video.zip .)
rm -rf "$B"
ls -la /tmp/dotmate-video.zip
