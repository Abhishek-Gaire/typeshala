#!/usr/bin/env bash

# Drive the Typeshala native Tauri window in a private X11 display.
# Source this file, then run ts_start, ts_launch, ts_shot, ts_click_text,
# ts_key, ts_verify_profiles, and ts_stop.

TS_ROOT=${TS_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}
TS_DISPLAY=${TS_DISPLAY:-:99}
TS_W=${TS_W:-1024}
TS_H=${TS_H:-768}
TS_RUN=${TS_RUN:-/tmp/typeshala_tauri_run}
TS_LOG=$TS_RUN/tauri.log
TS_XDG_CONFIG=$TS_RUN/xdg/config
TS_XDG_DATA=$TS_RUN/xdg/data
TS_XDG_CACHE=$TS_RUN/xdg/cache

_ts_x() { DISPLAY=$TS_DISPLAY "$@"; }

ts_start() {
  mkdir -p "$TS_RUN" "$TS_XDG_CONFIG" "$TS_XDG_DATA" "$TS_XDG_CACHE"
  if _ts_x xdpyinfo >/dev/null 2>&1; then
    echo "Display $TS_DISPLAY is already in use; set TS_DISPLAY to a free display" >&2
    return 1
  fi
  Xvfb "$TS_DISPLAY" -screen 0 "${TS_W}x${TS_H}x24" +extension GLX +render -noreset \
    >"$TS_RUN/xvfb.log" 2>&1 &
  local pid=$!
  echo "$pid" >"$TS_RUN/xvfb.pid"
  local i
  for i in $(seq 40); do
    if ! kill -0 "$pid" 2>/dev/null; then
      echo "Xvfb exited before taking display $TS_DISPLAY; see $TS_RUN/xvfb.log" >&2
      return 1
    fi
    _ts_x xdpyinfo >/dev/null 2>&1 && return 0
    sleep 0.25
  done
  kill "$pid" 2>/dev/null
  echo "Xvfb did not start; see $TS_RUN/xvfb.log" >&2
  return 1
}

ts_launch() {
  : >"$TS_LOG"
  (
    cd "$TS_ROOT" &&
    exec setsid env -u WAYLAND_DISPLAY XDG_SESSION_TYPE=x11 \
      DISPLAY="$TS_DISPLAY" LIBGL_ALWAYS_SOFTWARE=1 \
      XDG_CONFIG_HOME="$TS_XDG_CONFIG" \
      XDG_DATA_HOME="$TS_XDG_DATA" \
      XDG_CACHE_HOME="$TS_XDG_CACHE" \
      npm run tauri dev
  ) >"$TS_RUN/stdout.log" 2>"$TS_LOG" &
  echo $! >"$TS_RUN/tauri.pid"

  local i
  for i in $(seq 120); do
    if _ts_x xdotool search --name "Typeshala" windowfocus --sync >/dev/null 2>&1; then
      sleep 1
      return 0
    fi
    local window
    window=$(_ts_x xdotool search --onlyvisible --name "." 2>/dev/null | head -1)
    if [ -n "$window" ]; then
      _ts_x xdotool windowfocus --sync "$window" >/dev/null 2>&1 || true
      sleep 1
      return 0
    fi
    sleep 0.25
  done
  echo "Typeshala window never appeared; log tail:" >&2
  tail -30 "$TS_LOG" >&2
  return 1
}

ts_shot() {
  mkdir -p "$(dirname "${1:-$TS_RUN/frame.png}")"
  _ts_x import -window root "${1:-$TS_RUN/frame.png}"
}

ts_click() {
  _ts_x xdotool mousemove "$1" "$2"
  sleep 0.15
  _ts_x xdotool mousedown 1
  sleep 0.12
  _ts_x xdotool mouseup 1
}

ts_key() {
  _ts_x xdotool key "$@"
}

ts_type() {
  _ts_x xdotool type --delay 25 "$1"
}

# The bundled Inter makes tesseract misread some longer words at native size
# ("Learners" -> "Leamers"), so text lookup retries on a 2x upscale. Short
# labels such as "OK" read better natively, hence native goes first and the
# retry only runs when the first pass finds nothing. TSV coordinates from an
# upscaled pass are divided back to screenshot pixels before clicking.
TS_OCR_SCALE=2

ts_ocr_image() {
  # Echo the path of an upscaled copy of the screenshot passed as $1.
  local src=$1
  local up=${src%.png}-2x.png
  magick "$src" -resize "${TS_OCR_SCALE}00%" "$up"
  printf '%s\n' "$up"
}

ts_ocr() {
  ts_shot "${TS_RUN}/ocr.png"
  tesseract "${TS_RUN}/ocr.png" stdout 2>/dev/null
}

# Print "x y" centre of the first exact alnum-normalized match in a TSV,
# scaling coordinates by $3 (1 for a native image, TS_OCR_SCALE for an upscale).
_ts_ocr_find() {
  local needle=$1 tsv=$2 scale=$3
  awk -F '\t' -v needle="$needle" -v scale="$scale" '
    $1 == 5 {
      word=tolower($12);
      wanted=tolower(needle);
      gsub(/[^[:alnum:]]/, "", word);
      gsub(/[^[:alnum:]]/, "", wanted);
      if (word != wanted) next;
      x=$7; y=$8; w=$9; h=$10;
      printf "%d %d\n", int((x+w/2)/scale), int((y+h/2)/scale);
      exit
    }
  ' "$tsv"
}

ts_click_text() {
  local needle=$1
  ts_shot "${TS_RUN}/ocr.png"
  tesseract "${TS_RUN}/ocr.png" "$TS_RUN/ocr" --psm 11 tsv 2>/dev/null
  local match
  match=$(_ts_ocr_find "$needle" "$TS_RUN/ocr.tsv" 1)
  if [ -z "$match" ]; then
    local up
    up=$(ts_ocr_image "${TS_RUN}/ocr.png")
    tesseract "$up" "$TS_RUN/ocr-2x" --psm 11 tsv 2>/dev/null
    match=$(_ts_ocr_find "$needle" "$TS_RUN/ocr-2x.tsv" "$TS_OCR_SCALE")
  fi
  if [ -z "$match" ]; then
    echo "Text not found on screen: $needle" >&2
    return 1
  fi
  ts_click $match
}

ts_store_file() {
  find "$TS_XDG_DATA" -type f -name "typeshala.json" -print -quit
}

ts_store_probe() {
  local store
  store=$(ts_store_file)
  [ -n "$store" ] || {
    echo "Typeshala store was not found" >&2
    return 1
  }
  python3 - "$store" <<'PY'
import json
import sys

with open(sys.argv[1], "r", encoding="utf-8") as handle:
    data = json.load(handle)

print(json.dumps({
    "meta": data.get("meta"),
    "profiles": data.get("profiles", []),
    "attemptCount": len(data.get("attempts", [])),
}, ensure_ascii=False, indent=2))
PY
}

ts_verify_profiles() {
  local bad=0
  local store

  ts_shot "$TS_RUN/start.png"
  sleep 3
  ts_key Escape
  sleep 1
  ts_shot "$TS_RUN/practice.png"

  store=$(ts_store_file)
  if [ -z "$store" ]; then
    echo "FAIL store migration: store not found"
    bad=1
  elif ! python3 - "$store" <<'PY'
import json
import sys

with open(sys.argv[1], "r", encoding="utf-8") as handle:
    data = json.load(handle)

meta = data.get("meta", {})
profiles = data.get("profiles", [])
assert meta.get("schemaVersion") == 2
assert len(profiles) == 1
assert meta.get("activeProfileId") == profiles[0].get("id")
assert profiles[0].get("name")
print("PASS migration: one profile, schema 2, active profile")
PY
  then
    bad=1
  fi

  if ts_click_text "Learners"; then
    sleep 1
    ts_shot "$TS_RUN/manager-one-profile.png"
  else
    bad=1
  fi

  if ts_click_text "Add"; then
    sleep 0.5
    ts_click 430 290
    ts_key ctrl+a
    ts_type "Second Learner"
    ts_shot "$TS_RUN/create-draft.png"
    if ts_click_text "OK"; then
      sleep 1
      ts_shot "$TS_RUN/created.png"
    else
      bad=1
    fi
  else
    bad=1
  fi

  store=$(ts_store_file)
  if [ -n "$store" ] && python3 - "$store" <<'PY'
import json
import sys

with open(sys.argv[1], "r", encoding="utf-8") as handle:
    data = json.load(handle)

profiles = data.get("profiles", [])
active = data.get("meta", {}).get("activeProfileId")
assert len(profiles) == 2
second = next((p for p in profiles if p.get("name") == "Second Learner"), None)
assert second is not None
assert active == second.get("id")
print("PASS create: second profile persisted and activated")
PY
  then
    :
  else
    echo "FAIL create: profile state not persisted"
    bad=1
  fi

  if [ "$bad" -eq 0 ]; then
    echo "PASS"
  else
    echo "FAIL"
  fi
  return "$bad"
}

ts_stop() {
  if [ -f "$TS_RUN/tauri.pid" ]; then
    local pid
    pid=$(cat "$TS_RUN/tauri.pid")
    kill -- "-$pid" 2>/dev/null || kill "$pid" 2>/dev/null
  fi
  if [ -f "$TS_RUN/xvfb.pid" ]; then
    local pid
    pid=$(cat "$TS_RUN/xvfb.pid")
    kill "$pid" 2>/dev/null
  fi
  sleep 0.25
  return 0
}
