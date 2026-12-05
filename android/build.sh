#!/usr/bin/env bash
set -euo pipefail

here="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
game="$(realpath "${1:?Indica dónde has descomprimido el juego autorizado}")"
output="$(realpath -m "${2:?Indica una ruta de salida para el APK}")"
export PATH="${JAVA_HOME:?Configura JAVA_HOME}/bin:$PATH"
sdk="${ANDROID_SDK_ROOT:?Configura ANDROID_SDK_ROOT}"
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
: "${ANDROID_KEYSTORE:?Configura ANDROID_KEYSTORE}"
: "${ANDROID_KEYSTORE_PASS_FILE:?Configura ANDROID_KEYSTORE_PASS_FILE}"

stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage"/{assets,classes,dex,res/drawable}
cp -R "$game" "$stage/assets/game"
cp -R "$here/res/values" "$stage/res/"
cp "$here/../desktop/build/icon.png" "$stage/res/drawable/icon.png"
cp "$here/android-landscape.css" "$stage/assets/game/css/"
python - "$stage/assets/game/index.html" <<'PY'
from pathlib import Path
import sys
page = Path(sys.argv[1])
html = page.read_text(encoding="utf-8")
if 'href="css/android-landscape.css"' not in html:
    updated = html.replace("</head>", '<link rel="stylesheet" href="css/android-landscape.css">\n</head>', 1)
    if updated == html:
        raise SystemExit("Falta el cierre de la cabecera de index.html")
    page.write_text(updated, encoding="utf-8")
PY
"$tools/aapt2" compile --dir "$stage/res" -o "$stage/resources.zip"
"$tools/aapt2" link -I "$platform" --manifest "$here/AndroidManifest.xml" \
    "$stage/resources.zip" -A "$stage/assets" -o "$stage/unsigned.apk"
javac --release 8 -cp "$platform" -d "$stage/classes" \
    "$here/src/io/github/pokessocer/offline/android/GameActivity.java"
jar --create --file "$stage/classes.jar" -C "$stage/classes" .
"$tools/d8" --min-api 26 --lib "$platform" --output "$stage/dex" "$stage/classes.jar"
python - "$stage" <<'PY'
from pathlib import Path
import sys
import zipfile
base = Path(sys.argv[1])
with zipfile.ZipFile(base / "unsigned.apk", "a", compression=zipfile.ZIP_DEFLATED) as out:
    out.write(base / "dex/classes.dex", "classes.dex")
PY
"$tools/zipalign" -f 4 "$stage/unsigned.apk" "$stage/aligned.apk"
"$tools/apksigner" sign --ks "$ANDROID_KEYSTORE" --ks-key-alias "${ANDROID_KEY_ALIAS:-pokessocer-offline}" \
    --ks-pass "file:$ANDROID_KEYSTORE_PASS_FILE" --out "$output" "$stage/aligned.apk"
