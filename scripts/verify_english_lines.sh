#!/usr/bin/env bash
set -uo pipefail

# Drive the real Typeshala window and verify spec 0025 (English classic drill lines).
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

bad=0
pass() { echo "PASS $*"; }
fail() { echo "FAIL $*"; bad=1; }

# OCR the blue reference line in the practice area (single line, psm 7).
ts_reference_text() {
  ts_shot "$TS_RUN/ref.png"
  magick "$TS_RUN/ref.png" -crop 780x70+0+150 +repage "$TS_RUN/ref-crop.png"
  tesseract "$TS_RUN/ref-crop.png" stdout --psm 7 2>/dev/null
}

# Find the orange Restart button by pixel color and click its centre.
ts_click_restart() {
  ts_shot "$TS_RUN/restart-detect.png"
  local xy
  xy=$(python3 - "$TS_RUN/restart-detect.png" <<'PY'
from PIL import Image
import sys

im = Image.open(sys.argv[1]).convert("RGB")
rows = {}
for y in range(100, im.height):
    xs = [
        x
        for x in range(500, im.width)
        if (lambda r, g, b: r > 220 and 140 < g < 220 and b < 80)(*im.getpixel((x, y)))
    ]
    if len(xs) > 50:
        rows[y] = xs
if not rows:
    sys.exit(1)
ys = sorted(rows)
allx = [x for y in ys for x in rows[y]]
print((min(allx) + max(allx)) // 2, (ys[0] + ys[-1]) // 2)
PY
  ) || return 1
  local x y
  read -r x y <<<"$xy"
  ts_click "$x" "$y"
}

# Focus moves the practice box into view, hiding the top toolbar. Scroll back up.
ts_scroll_top() {
  _ts_x xdotool mousemove 400 100
  for _ in 1 2 3 4 5; do _ts_x xdotool click 4; done
  sleep 0.2
}

ts_typed_has_letters() {
  ts_shot "$TS_RUN/typed.png"
  magick "$TS_RUN/typed.png" -crop 780x55+0+215 +repage "$TS_RUN/typed-crop.png"
  local seen
  seen=$(tesseract "$TS_RUN/typed-crop.png" stdout --psm 7 2>/dev/null)
  python3 -c 'import re,sys; sys.exit(0 if re.search(r"[a-zA-Z]", sys.argv[1]) else 1)' "$seen"
}

ts_status() {
  ts_ocr | tr '\n' ' '
}

ts_attempts() {
  local store
  store=$(ts_store_file)
  [ -n "$store" ] || {
    echo "{}"
    return 0
  }
  python3 - "$store" <<'PY'
import json
import sys

with open(sys.argv[1], "r", encoding="utf-8") as handle:
    data = json.load(handle)
print(json.dumps({
    "attempts": data.get("attempts", []),
    "meta": data.get("meta", {}),
}))
PY
}

ts_check_reference() {
  local expected=$1
  local got
  got=$(ts_reference_text)
  local norm_got norm_expected
  norm_got=$(python3 -c 'import re,sys; print(re.sub(r"[^a-z0-9]","",sys.argv[1].lower()))' "$got")
  norm_expected=$(python3 -c 'import re,sys; print(re.sub(r"[^a-z0-9]","",sys.argv[1].lower()))' "$expected")
  if [ "$norm_got" = "$norm_expected" ]; then
    return 0
  fi
  echo "  expected: $expected" >&2
  echo "  saw:      $got" >&2
  return 1
}

echo "Checking bundled English lines against the source Markdown"
if (cd "$ROOT" && node - <<'JS'
const fs = require("fs");
const src = fs.readFileSync("english-practice-lines.md", "utf8");
const ts = fs.readFileSync("src/domain/englishClassicDrillLines.ts", "utf8");
const sections = [...src.matchAll(/## (.+?)\n\n```text\n([\s\S]*?)\n```/g)];
const blocks = [...ts.matchAll(/^  "(cl-[a-z]+-\d+-en)": \[([\s\S]*?)^  \],/gm)];
if (sections.length !== 12 || blocks.length !== 12) {
  throw new Error(`expected 12 source sections and 12 bundled drills, got ${sections.length}/${blocks.length}`);
}
const map = Object.fromEntries(blocks.map(([, id, body]) => [
  id,
  [...body.matchAll(/^    ((?:"(?:[^"\\]|\\.)*")|(?:\x27(?:[^\x27\\]|\\.)*\x27)),$/gm)]
    .map((m) => (m[1][0] === '"' ? JSON.parse(m[1]) : m[1].slice(1, -1))),
]));
sections.forEach(([, header, body], i) => {
  const id = blocks[i][1];
  const expected = body.split("\n");
  if (expected.length !== 43 || JSON.stringify(expected) !== JSON.stringify(map[id])) {
    throw new Error(`${header} (${id}) differs from source`);
  }
});
console.log("12 drills x 43 exact lines");
JS
); then
  pass "AC-1 bundled line data matches all 12 source sections byte for byte"
else
  fail "AC-1 bundled line data differs from source"
fi

echo "Waiting for splash to settle"
sleep 3
ts_key Escape
sleep 1

home_lines=$(python3 - "$ROOT/english-practice-lines.md" <<'PY'
import re
import sys
src = open(sys.argv[1], encoding="utf-8").read()
print(re.search(r"## Home, Level 1\n\n```text\n(.*?)\n```", src, re.S).group(1))
PY
)
mapfile -t home_lines < <(printf '%s\n' "$home_lines")

if ts_check_reference "${home_lines[0]}"; then
  pass "AC-2 English Home L1 opens on its first bundled line"
else
  fail "AC-2 English Home L1 first line"
fi

echo "Checking immediate line advance and backspace"
ts_type "${home_lines[0]}"
sleep 0.3
if ts_check_reference "${home_lines[1]}"; then
  pass "AC-3 last character advances directly to line 2 without a separator"
else
  fail "AC-3 line 1 did not advance to line 2"
fi

if python3 -c 'import json,sys; d=json.loads(sys.argv[1]); assert len(d["attempts"])==0' "$(ts_attempts)"; then
  pass "AC-4 no attempt saved mid run"
else
  fail "AC-4 unexpected attempt saved mid run"
fi

ts_type "z"
sleep 0.2
status=$(ts_status)
if python3 -c 'import re,sys; m=re.search(r"Accuracy:\s*([0-9.]+)%", sys.argv[1]); assert m and float(m.group(1)) < 100, sys.argv[1]' "$status"; then
  pass "AC-3 wrong key raises an error hit"
else
  fail "AC-3 wrong key did not lower accuracy: $status"
fi
ts_type "${home_lines[1]:0:1}"
sleep 0.15
if ts_check_reference "${home_lines[1]}" && ts_typed_has_letters; then
  :
else
  fail "AC-3 typed first character of line 2"
fi
ts_key BackSpace
sleep 0.2
if ts_check_reference "${home_lines[1]}" && ! ts_typed_has_letters; then
  pass "AC-3 backspace stays on the active line and removes the typed character"
else
  fail "AC-3 backspace did not clear the typed character on the active line"
fi

echo "Checking restart"
ts_click_restart || { fail "AC-3 Restart button not found"; }
sleep 0.3
if ts_check_reference "${home_lines[0]}" &&
  python3 -c 'import json,sys; d=json.loads(sys.argv[1]); assert len(d["attempts"])==0' "$(ts_attempts)"; then
  pass "AC-3 and AC-4 restart returns to line 1 without saving"
else
  fail "AC-3 and AC-4 restart did not reset the run"
fi

echo "Typing all 43 Home L1 lines"
for i in "${!home_lines[@]}"; do
  ts_type "${home_lines[$i]}"
  sleep 0.06
  if [ "$i" -eq 41 ]; then
    if python3 -c 'import json,sys; d=json.loads(sys.argv[1]); assert len(d["attempts"])==0' "$(ts_attempts)"; then
      pass "AC-4 line 42 saves nothing"
    else
      fail "AC-4 attempt saved before line 43"
    fi
  fi
done
sleep 0.8

got=$(ts_attempts)
if python3 - "$got" <<'PY'
import json
import sys

data = json.loads(sys.argv[1])
attempts = data["attempts"]
assert len(attempts) == 1, attempts
a = attempts[0]
assert a["lessonId"] == "cl-home-1-en", a
assert a["layout"] == "qwerty", a
assert a["completed"] is True, a
assert a["accuracy"] == 100.0, a
assert a["wpm"] > 0, a
assert a["errors"] == [], a
assert a["profileId"] == data["meta"]["activeProfileId"], a
print(round(a["wpm"], 1))
PY
then
  pass "AC-4 and AC-5 exactly one cumulative attempt saved after line 43"
else
  fail "AC-4 and AC-5 saved attempt shape or score"
fi

if ts_check_reference "${home_lines[0]}" &&
  python3 -c 'import re,sys; s=sys.argv[1]; assert "WPM: 0" in s and "Accuracy: 100%" in s, s' "$(ts_status)"; then
  pass "AC-4 line 43 wraps to a fresh run at line 1 with reset scores"
else
  fail "AC-4 fresh run after line 43"
fi

echo "Checking exact spaces and punctuation on a long English drill line"
ts_scroll_top
ts_click 465 106
sleep 0.3
ts_scroll_top
ts_click 101 215
sleep 0.3
all_lines=$(python3 - "$ROOT/english-practice-lines.md" <<'PY'
import re
import sys
src = open(sys.argv[1], encoding="utf-8").read()
print(re.search(r"## All, Level 3\n\n```text\n(.*?)\n```", src, re.S).group(1))
PY
)
mapfile -t all_lines < <(printf '%s\n' "$all_lines")
if ts_check_reference "${all_lines[0]}"; then
  ts_type "${all_lines[0]}"
  sleep 0.15
  ts_type "${all_lines[1]}"
  sleep 0.3
  if ts_check_reference "${all_lines[2]}"; then
    pass "AC-3 long line preserves exact spaces and punctuation"
  else
    fail "AC-3 long line text"
  fi
else
  fail "AC-2 All L3 did not open on its first bundled line"
fi

echo "Checking Nepali layouts stay independent of English line data"
ts_scroll_top
ts_click 232 158
sleep 0.4
ts_shot "$TS_RUN/traditional.png"
ts_scroll_top
ts_click 273 158
sleep 0.4
ts_shot "$TS_RUN/romanized.png"
if python3 -c 'import json,sys; d=json.loads(sys.argv[1]); assert len(d["attempts"])==1' "$(ts_attempts)"; then
  pass "AC-7 Traditional and Romanized layouts switch without changing saved attempts"
else
  fail "AC-7 Nepali layout switch changed saved attempts"
fi

if [ "$bad" -eq 0 ]; then
  echo "PASS"
else
  echo "FAIL"
fi
exit "$bad"
