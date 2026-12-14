#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "== Checking build platform =="

ARCH="$(uname -m)"
if [[ "$ARCH" != "x86_64" ]]; then
  echo "ERROR: Build harus dijalankan pada Linux x86_64. Detected: $ARCH"
  exit 1
fi

if ! command -v getconf >/dev/null 2>&1; then
  echo "ERROR: getconf tidak ditemukan."
  exit 1
fi

GLIBC_VERSION="$(getconf GNU_LIBC_VERSION | awk '{print $2}')"
GLIBC_MAJOR="${GLIBC_VERSION%%.*}"
GLIBC_MINOR="${GLIBC_VERSION#*.}"

if (( GLIBC_MAJOR < 2 || (GLIBC_MAJOR == 2 && GLIBC_MINOR < 28) )); then
  echo "ERROR: glibc minimal 2.28. Detected: $GLIBC_VERSION"
  exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [[ "$NODE_MAJOR" != "24" ]]; then
  echo "ERROR: Build membutuhkan Node.js 24.x LTS. Detected: $(node --version)"
  exit 1
fi

echo "Node: $(node --version)"
echo "Architecture: $ARCH"
echo "glibc: $GLIBC_VERSION"

echo "== Installing production dependencies =="
npm ci --omit=dev

echo "== Bundling application JavaScript =="
mkdir -p dist
npx --yes esbuild@0.25.12 index.js \
  --bundle \
  --platform=node \
  --format=cjs \
  --target=node24 \
  --external:bcrypt \
  --external:better-sqlite3 \
  '--banner:js=const { createRequire } = require("node:module"); require = createRequire(process.execPath);' \
  --outfile=dist/sea-main.cjs

echo "== Creating SEA preparation blob =="
node --experimental-sea-config sea/sea-config.json

echo "== Injecting SEA blob into Node.js executable =="
cp "$(command -v node)" dist/bulk-upload
npx --yes postject@1.0.0-alpha.6 dist/bulk-upload NODE_SEA_BLOB dist/sea-prep.blob \
  --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2

chmod 755 dist/bulk-upload

echo
echo "SEA executable created: $ROOT_DIR/dist/bulk-upload"
echo "Runtime files still required: views/, public/, .env, node_modules/"
echo "Configure UPLOAD_DATA_DIR to an absolute path outside the application directory."
