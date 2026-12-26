# Issue: Drilling gets stuck on the Preeti reph key `{`

**Summary**
In Nepali Traditional, free-typed text containing `{` (reph, the र् in हार्दिक) cannot be drilled to the end.

**Steps (component test, commit 9e54b2a)**

1. Open Free on the Traditional layout.
2. Type `xflb{s`.
3. Choose “Drill your typed text”.
4. Type `xflb{s` again.

**Actual:** free typing shows `हादि{क`. The drill accepts हादि and then stops at `{`.

**Expected:** free typing shows हार्दिक and the drill can be completed.

**Notes**
`src/domain/preeti.ts` says reph is deliberately left out as a single unit, so supporting it needs a design decision. A smaller first step is to stop unsupported characters from blocking a drill.

---

# Issue: Romanized free typing drops typed letters

**Summary**
On the Romanized layout, some letters disappear in free typing.

**Steps (`convertFreeText`, commit 9e54b2a)**
Type `ne`, or `nepal`.

**Actual:** `ne` shows `e` and `nepal` shows `eपl`. The `n` is lost.

**Expected:** every typed key is either converted or left visible.

**Notes**
The Romanized scheme has no vowel signs, so this issue does not ask for नेपाल. It asks that input is never silently discarded.

---

Both were found with simulated key presses, not in the running app. Confirm them there before filing.
