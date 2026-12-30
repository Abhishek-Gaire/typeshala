#!/usr/bin/env bash
set -uo pipefail

ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
source "$ROOT/scripts/tauri_drive.sh"

cleanup() {
  ts_stop
}
trap cleanup EXIT

rm -rf "$TS_RUN"
echo "Starting private display"
ts_start || exit 1
echo "Launching Typeshala"
ts_launch || exit 1
echo "Verifying profiles"

ts_verify_profiles
