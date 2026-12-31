#!/bin/bash
# Builds Musi.apk without Android Studio. Usage: build.sh <exported web folder> <keystore> <password> <output.apk>
# Needs (Ubuntu): aapt zipalign apksigner dalvik-exchange libandroid-23-java, Java and Python with Pillow.
set -euo pipefail; WEB=$(realpath "$1"); KEYS=$(realpath "$2"); export PASS=$3; OUT=$(realpath -m "$4"); cd "$(dirname "$0")"
J=/usr/lib/android-sdk/platforms/android-23/android.jar; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir -p $T/{cls,a}
cp -r "$WEB" $T/a/web; cp -r res $T/res; python3 icons.py ../../public/logo.png $T/res
V=$(python3 -c "import json;print(json.load(open('$WEB/version.json'))['version'])"); C=$(python3 -c "import json;print(json.load(open('$WEB/version.json'))['build']//60000)")
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath $J -d $T/cls src/com/musi/app/*.java 2>&1 | grep -E "error|\.java:" || true
test -f $T/cls/com/musi/app/Musi.class
dalvik-exchange --dex --min-sdk-version=26 --output=$T/classes.dex $T/cls
aapt package -f -M AndroidManifest.xml -S $T/res -A $T/a -I $J --min-sdk-version 29 --target-sdk-version 34 --version-code $C --version-name $V --ignore-assets '!.nothing' -F $T/raw.apk
(cd $T && aapt add raw.apk classes.dex >/dev/null); zipalign -f 4 $T/raw.apk $T/al.apk
apksigner sign --ks "$KEYS" --ks-key-alias musi --ks-pass env:PASS --min-sdk-version 29 --out "$OUT" $T/al.apk; rm -f "$OUT.idsig"; apksigner verify --min-sdk-version 29 "$OUT"
