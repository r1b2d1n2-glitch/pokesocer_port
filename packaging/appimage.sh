#!/usr/bin/env bash
set -euo pipefail
tool="${1:?Indica la ruta de appimagetool}"
mkdir -p dist
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
chmod 0755 "$stage"
install -Dm755 dist/pokessocer "$stage/usr/bin/pokessocer"
install -Dm755 packaging/AppRun "$stage/AppRun"
install -Dm644 packaging/pokessocer.png "$stage/pokessocer.png"
install -Dm644 packaging/pokessocer.desktop "$stage/pokessocer.desktop"
ARCH=x86_64 APPIMAGE_EXTRACT_AND_RUN=1 "$tool" "$stage" dist/PokeSSoccer-Linux-x86_64.AppImage
