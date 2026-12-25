$ErrorActionPreference='Stop'
$env:JAVA_HOME='C:\Program Files\Android\Android Studio\jbr'
$java="$env:JAVA_HOME\bin"
$sdk="$HOME\AppData\Local\Android\Sdk"
$bt="$sdk\build-tools\35.0.0"
$jar="$sdk\platforms\android-35\android.jar"
New-Item classes,dex -ItemType Directory -Force | Out-Null
function Confirm-BuildStep {if ($LASTEXITCODE -ne 0){throw "Build failed $LASTEXITCODE"}}
& "$bt/aapt2.exe" compile --dir res -o res.zip
Confirm-BuildStep
& "$bt/aapt2.exe" link -I $jar --manifest AndroidManifest.xml -o base.apk res.zip
Confirm-BuildStep
& "$java/javac.exe" -source 8 -target 8 -encoding UTF-8 -classpath $jar -d classes MainActivity.java
Confirm-BuildStep
& "$java/jar.exe" cf classes.jar -C classes .
Confirm-BuildStep
& "$java/java.exe" -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 29 --lib $jar --output dex classes.jar
Confirm-BuildStep
& ../.venv/Scripts/python.exe add.py
Confirm-BuildStep
& "$bt/zipalign.exe" -f 4 base.apk aligned.apk
Confirm-BuildStep
if(!(Test-Path signing.p12)){
 $env:RETRACE_KEY=[guid]::NewGuid().ToString('N')
 Set-Content -NoNewline -Path key.local -Value $env:RETRACE_KEY
 & "$java/keytool.exe" -genkeypair -keystore signing.p12 -storepass:env RETRACE_KEY -alias retrace -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=RETRACE Local Demo"
 Confirm-BuildStep
}
$env:RETRACE_KEY=Get-Content key.local -Raw
& "$java/java.exe" -jar "$bt/lib/apksigner.jar" sign --ks signing.p12 --ks-pass env:RETRACE_KEY --v4-signing-enabled false --out ../../RETRACE.apk aligned.apk
Confirm-BuildStep
& "$java/java.exe" -jar "$bt/lib/apksigner.jar" verify --verbose ../../RETRACE.apk
Confirm-BuildStep
& "$bt/aapt.exe" dump badging ../../RETRACE.apk | Select-Object -First 7


