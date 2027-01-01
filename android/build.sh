#!/usr/bin/env bash
# يبني التطبيق من حزم أوبنتو: aapt apksigner zipalign dalvik-exchange android-framework-res libandroid-23-java openjdk-17
# الاستخدام: KEYSTORE=مسار KEYPASS=كلمة android/build.sh
set -euo pipefail
cd "$(dirname "$0")"; rm -rf build; mkdir -p build/{gen,classes,stubs,res} build/assets/web
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar; FW=/usr/share/android-framework-res/framework-res.apk
cp -r ../dist/client/. build/assets/web/; rm -rf build/assets/web/{shots,og.jpg,robots.txt}; cp -r res/. build/res/
# الأيقونات
ICON=../public/icon.svg; HEX="$(sed -e 's/<svg[^>]*>//' -e 's#</svg>##' $ICON)"
for d in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do n=${d%%:*}; s=${d##*:}; mkdir -p build/res/mipmap-$n
  echo "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 108 108'><rect x='6' y='6' width='96' height='96' rx='24' fill='#2b4590'/><svg x='18' y='18' width='72' height='72' viewBox='0 0 64 64'>$HEX</svg></svg>" | rsvg-convert -w $s -h $s > build/res/mipmap-$n/icon.png
  f=$((s*108/48)); echo "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 108 108'><svg x='26' y='26' width='56' height='56' viewBox='0 0 64 64'>$HEX</svg></svg>" | rsvg-convert -w $f -h $f > build/res/mipmap-$n/icon_fg.png; done
mkdir -p build/res/drawable-xhdpi; cp banner.png build/res/drawable-xhdpi/banner.png
aapt package -f -m -J build/gen -M AndroidManifest.xml -S build/res -I $FW
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -d build/stubs $(find stubs -name '*.java') 2>&1 | grep -v warning || true
javac -nowarn -source 8 -target 8 -bootclasspath $JAR -cp build/stubs -d build/classes $(find src build/gen -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/classes
aapt package -f -M AndroidManifest.xml -S build/res -A build/assets -I $FW -0 arsc -0 woff2 -0 png -F build/raw.apk
(cd build && aapt add raw.apk classes.dex >/dev/null)
zipalign -f -p 4 build/raw.apk build/aligned.apk
apksigner sign --ks "$KEYSTORE" --ks-pass "pass:$KEYPASS" --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out build/huroof-classic.apk build/aligned.apk
apksigner verify --print-certs -v build/huroof-classic.apk | grep -E "Verified|SHA-256 digest" | head -5
