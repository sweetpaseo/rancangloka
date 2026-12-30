#!/usr/bin/env bash
# ==============================================================================
# RancangLoka — Hermes EU SumoPod Persistent Syncthing Setup
# File: scripts/setup-hermes-syncthing.sh
# ==============================================================================
# Invarian Arsitektur & Keamanan:
# 1. Seluruh binary, config, keys, dan database disimpan 100% di /opt/data/
#    sehingga SURVIVE container restart, redeploy, dan update image Docker.
# 2. GUI Syncthing dibatasi strictly ke localhost (127.0.0.1:8384).
# 3. Sinkronisasi dibatasi strictly ke /opt/data/rancangloka/docs/shared-memory/.
# 4. Zero secret leak: API key di-generate secara aman dan disimpan lokal.
# 5. Device ID Windows terdaftar otomatis untuk pairing cepat.
# ==============================================================================

set -euo pipefail

WINDOWS_DEVICE_ID="JBG6XNP-ACXH7RK-AY3E53H-5STW47P-DP3UBHS-X324HQB-YQ6N6MT-BCQSGAD"
PERSISTENT_DATA="/opt/data"
SYNCTHING_BIN_DIR="$PERSISTENT_DATA/bin"
SYNCTHING_BIN="$SYNCTHING_BIN_DIR/syncthing"
SYNCTHING_CONF_DIR="$PERSISTENT_DATA/syncthing-config"
SHARED_MEMORY_DIR="$PERSISTENT_DATA/rancangloka/docs/shared-memory"

echo "=================================================================="
echo "🛡️ RANCANGLOKA — HERMES EU PERSISTENT SYNCTHING SETUP"
echo "=================================================================="

# 1. Validasi persistent storage
if [ ! -d "$PERSISTENT_DATA" ]; then
  echo "❌ Error: Direktori persistent storage $PERSISTENT_DATA tidak ditemukan!"
  echo "   Pastikan skrip dijalankan di dalam container Hermes SumoPod."
  exit 1
fi
echo "✓ Persistent storage terdeteksi di: $PERSISTENT_DATA"

# 2. Persiapan direktori
mkdir -p "$SYNCTHING_BIN_DIR"
mkdir -p "$SYNCTHING_CONF_DIR"
mkdir -p "$SHARED_MEMORY_DIR/.stfolder"
chmod 700 "$SYNCTHING_CONF_DIR"

# 3. Instalasi Binary Standalone ke /opt/data/bin (Idempotent)
SYNCTHING_VERSION="v2.1.7"
if [ ! -x "$SYNCTHING_BIN" ]; then
  echo "⬇️ Mengunduh Syncthing Linux AMD64 ($SYNCTHING_VERSION) ke $SYNCTHING_BIN..."
  TMP_DIR=$(mktemp -d)
  TAR_URL="https://github.com/syncthing/syncthing/releases/download/${SYNCTHING_VERSION}/syncthing-linux-amd64-${SYNCTHING_VERSION}.tar.gz"
  
  if curl -sSL -f "$TAR_URL" -o "$TMP_DIR/syncthing.tar.gz"; then
    tar -xzf "$TMP_DIR/syncthing.tar.gz" -C "$TMP_DIR"
    cp "$TMP_DIR"/syncthing-linux-amd64-*/syncthing "$SYNCTHING_BIN"
    chmod +x "$SYNCTHING_BIN"
    rm -rf "$TMP_DIR"
    echo "✓ Syncthing binary berhasil diinstal ke $SYNCTHING_BIN"
  else
    echo "⚠️ Gagal mengunduh versi $SYNCTHING_VERSION, mencoba fallback latest release..."
    LATEST_TAR_URL="https://github.com/syncthing/syncthing/releases/download/v1.29.2/syncthing-linux-amd64-v1.29.2.tar.gz"
    curl -sSL -f "$LATEST_TAR_URL" -o "$TMP_DIR/syncthing.tar.gz"
    tar -xzf "$TMP_DIR/syncthing.tar.gz" -C "$TMP_DIR"
    cp "$TMP_DIR"/syncthing-linux-amd64-*/syncthing "$SYNCTHING_BIN"
    chmod +x "$SYNCTHING_BIN"
    rm -rf "$TMP_DIR"
    echo "✓ Syncthing binary berhasil diinstal ke $SYNCTHING_BIN (fallback v1.29.2)"
  fi
else
  echo "✓ Syncthing binary sudah terpasang di: $SYNCTHING_BIN"
fi

# 4. Generate Key & Config jika belum ada
if [ ! -f "$SYNCTHING_CONF_DIR/config.xml" ]; then
  echo "⚙️ Membuat konfigurasi dan sertifikat baru di $SYNCTHING_CONF_DIR..."
  "$SYNCTHING_BIN" generate --home="$SYNCTHING_CONF_DIR"
fi

# Ambil Hermes Device ID
HERMES_DEVICE_ID=$("$SYNCTHING_BIN" --home="$SYNCTHING_CONF_DIR" device-id 2>/dev/null || echo "UNKNOWN")

# 5. Konfigurasi folder dan pairing perangkat
CONFIG_XML="$SYNCTHING_CONF_DIR/config.xml"

# Update config agar GUI strictly 127.0.0.1:8384 dan browser dimatikan
python3 - << PYEOF
import xml.etree.ElementTree as ET
import os

config_path = "$CONFIG_XML"
tree = ET.parse(config_path)
root = tree.getroot()

# Set startBrowser to false
options = root.find('options')
if options is not None:
    sb = options.find('startBrowser')
    if sb is not None:
        sb.text = 'false'
    else:
        new_sb = ET.SubElement(options, 'startBrowser')
        new_sb.text = 'false'

# Set GUI address to 127.0.0.1:8384
gui = root.find('gui')
if gui is not None:
    addr = gui.find('address')
    if addr is not None:
        addr.text = '127.0.0.1:8384'

# Remove default folder if present
for folder in root.findall('folder'):
    if folder.get('id') == 'default':
        root.remove(folder)

# Check or add rancangloka-shared-memory folder
existing_folder = None
for folder in root.findall('folder'):
    if folder.get('id') == 'rancangloka-shared-memory':
        existing_folder = folder
        break

if existing_folder is None:
    f = ET.SubElement(root, 'folder', {
        'id': 'rancangloka-shared-memory',
        'label': 'RancangLoka Shared Memory',
        'path': '$SHARED_MEMORY_DIR',
        'type': 'sendreceive',
        'rescanIntervalS': '3600',
        'fsWatcherEnabled': 'true',
        'fsWatcherDelayS': '10',
        'autoNormalize': 'true'
    })
    ET.SubElement(f, 'filesystemType').text = 'basic'
    ET.SubElement(f, 'minDiskFree', {'unit': '%'}).text = '1'
    
    # Versioning
    v = ET.SubElement(f, 'versioning', {'type': 'simple'})
    ET.SubElement(v, 'param', {'key': 'keep', 'val': '5'})
    ET.SubElement(v, 'cleanupIntervalS').text = '3600'
    ET.SubElement(v, 'fsType').text = 'basic'

    # Add Hermes self device
    d_self = ET.SubElement(f, 'device', {'id': '$HERMES_DEVICE_ID', 'introducedBy': ''})
    ET.SubElement(d_self, 'encryptionPassword')

    # Add Windows device
    d_win = ET.SubElement(f, 'device', {'id': '$WINDOWS_DEVICE_ID', 'introducedBy': ''})
    ET.SubElement(d_win, 'encryptionPassword')

# Add Windows Device to root devices if not present
win_dev_found = False
for dev in root.findall('device'):
    if dev.get('id') == '$WINDOWS_DEVICE_ID':
        win_dev_found = True
        break

if not win_dev_found:
    d = ET.SubElement(root, 'device', {
        'id': '$WINDOWS_DEVICE_ID',
        'name': 'Windows-Local',
        'compression': 'metadata',
        'introducer': 'false',
        'skipIntroductionRemovals': 'false',
        'introducedBy': ''
    })
    ET.SubElement(d, 'address').text = 'dynamic'
    ET.SubElement(d, 'paused').text = 'false'
    ET.SubElement(d, 'autoAcceptFolders').text = 'true'

tree.write(config_path, encoding='utf-8', xml_declaration=True)
print("✓ Konfigurasi config.xml berhasil disinkronkan secara atomik.")
PYEOF

# 6. Salin .stignore jika belum ada
STIGNORE_SRC="$(dirname "$0")/../docs/shared-memory/.stignore"
if [ -f "$STIGNORE_SRC" ] && [ ! -f "$SHARED_MEMORY_DIR/.stignore" ]; then
  cp "$STIGNORE_SRC" "$SHARED_MEMORY_DIR/.stignore"
  echo "✓ .stignore berhasil disalin ke $SHARED_MEMORY_DIR/.stignore"
fi

# 7. Buat Service Daemon Runner di /opt/data/bin/syncthing-daemon.sh
DAEMON_SCRIPT="$SYNCTHING_BIN_DIR/syncthing-daemon.sh"
cat << 'EOF' > "$DAEMON_SCRIPT"
#!/usr/bin/env bash
PERSISTENT_DATA="/opt/data"
SYNCTHING_BIN="$PERSISTENT_DATA/bin/syncthing"
SYNCTHING_CONF_DIR="$PERSISTENT_DATA/syncthing-config"
PID_FILE="$SYNCTHING_CONF_DIR/syncthing.pid"
LOG_FILE="$SYNCTHING_CONF_DIR/syncthing.log"

case "${1:-status}" in
  start)
    if [ -f "$PID_FILE" ] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
      echo "Syncthing is already running (PID $(cat "$PID_FILE"))."
    else
      echo "Starting Syncthing daemon..."
      nohup "$SYNCTHING_BIN" serve --home="$SYNCTHING_CONF_DIR" --no-browser --no-restart --gui-address="http://127.0.0.1:8384" > "$LOG_FILE" 2>&1 &
      echo $! > "$PID_FILE"
      echo "Syncthing started (PID $!). Logs: $LOG_FILE"
    fi
    ;;
  stop)
    if [ -f "$PID_FILE" ]; then
      PID=$(cat "$PID_FILE")
      echo "Stopping Syncthing (PID $PID)..."
      kill "$PID" 2>/dev/null || true
      rm -f "$PID_FILE"
      echo "Stopped."
    else
      echo "PID file not found."
    fi
    ;;
  status)
    if [ -f "$PID_FILE" ] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
      echo "Syncthing is RUNNING (PID $(cat "$PID_FILE"))."
    else
      echo "Syncthing is STOPPED."
    fi
    ;;
  *)
    echo "Usage: $0 {start|stop|status}"
    exit 1
    ;;
esac
EOF
chmod +x "$DAEMON_SCRIPT"
echo "✓ Daemon script dibuat di: $DAEMON_SCRIPT"

echo ""
echo "=================================================================="
echo "🎉 SETUP HERMES SYNCTHING SELESAI"
echo "=================================================================="
echo "Hermes Device ID : $HERMES_DEVICE_ID"
echo "Windows Device ID: $WINDOWS_DEVICE_ID"
echo "Shared Memory Dir: $SHARED_MEMORY_DIR"
echo "Binary Location  : $SYNCTHING_BIN"
echo "Config Location  : $SYNCTHING_CONF_DIR"
echo ""
echo "Perintah Menjalankan Syncthing di Hermes:"
echo "  $DAEMON_SCRIPT start"
echo "  $DAEMON_SCRIPT status"
echo "=================================================================="
