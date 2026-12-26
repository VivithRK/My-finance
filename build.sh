#!/bin/bash
# Builds both APKs with the Ubuntu packages aapt, dalvik-exchange, zipalign, apksigner, libandroid-23-java.
set -e; cd "$(dirname "$0")"
# The signing password comes from the KEY_PASS variable or from signing.env (kept out of git).
[ -f signing.env ] && . ./signing.env
: "${KEY_PASS:?Set KEY_PASS or put KEY_PASS=... in signing.env}"; export KEY_PASS
J=/usr/lib/android-sdk/platforms/android-23/android.jar; VC=${1:-1}; VN=${2:-1.0}
rm -rf out; mkdir -p out/cls out/dex
[ -f khata.keystore ] || keytool -genkeypair -keystore khata.keystore -storepass:env KEY_PASS -keypass:env KEY_PASS -alias khata -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=My Finance" 2>/dev/null
mkdir -p out/gen; aapt package -f -m -J out/gen -M app/AndroidManifest.xml -S app/res -I $J
javac -nowarn -source 8 -target 8 -bootclasspath $J -d out/cls app/src/in/khata/money/*.java out/gen/in/khata/money/R.java 2>&1 | grep -v -i "warning\|Picked up\|^Note" || true
dalvik-exchange --dex --min-sdk-version=26 --output=out/dex/classes.dex out/cls
for K in full nosms; do
  mkdir -p out/$K; cp app/AndroidManifest.xml out/$K/; [ $K = nosms ] && sed -i '/READ_SMS/d' out/$K/AndroidManifest.xml
  aapt package -f -M out/$K/AndroidManifest.xml -S app/res -A app/assets -I $J --min-sdk-version 26 --target-sdk-version 34 --version-code $VC --version-name $VN -F out/$K/raw.apk out/dex
  zipalign -f 4 out/$K/raw.apk out/$K/al.apk
  apksigner sign --ks khata.keystore --ks-pass env:KEY_PASS --out out/my-finance-$K.apk out/$K/al.apk
  apksigner verify --min-sdk-version 26 out/my-finance-$K.apk && echo "$K ok $(stat -c %s out/my-finance-$K.apk)"
done
