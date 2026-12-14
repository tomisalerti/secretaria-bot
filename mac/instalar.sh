#!/bin/bash
# Instala el vigía de Beeper en la Mac de Tomi como LaunchAgent (arranca solo al prender la Mac).
# Uso: bash mac/instalar.sh   (desde la carpeta del repo)
set -euo pipefail
DIR="$HOME/.tomisalerti/secretaria"
LABEL="com.tomisalerti.secretaria-vigia"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
NODE="$(command -v node || true)"
if [ -z "$NODE" ]; then echo "Falta Node.js (brew install node)"; exit 1; fi

mkdir -p "$DIR"
cp "$(dirname "$0")/vigia.mjs" "$(dirname "$0")/package.json" "$DIR/"
(cd "$DIR" && npm install --omit=dev --silent)

if [ ! -f "$DIR/config.json" ]; then
  cp "$(dirname "$0")/config.ejemplo.json" "$DIR/config.json"
  echo "Completá $DIR/config.json y volvé a correr este script."
  exit 0
fi

mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"
cat > "$PLIST" <<PL
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array><string>$NODE</string><string>$DIR/vigia.mjs</string></array>
  <key>WorkingDirectory</key><string>$DIR</string>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>StandardOutPath</key><string>$HOME/Library/Logs/tomisalerti-secretaria-vigia.log</string>
  <key>StandardErrorPath</key><string>$HOME/Library/Logs/tomisalerti-secretaria-vigia.log</string>
</dict>
</plist>
PL
launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Vigía instalado. Log: ~/Library/Logs/tomisalerti-secretaria-vigia.log"
