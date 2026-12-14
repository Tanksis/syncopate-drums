# 04: Practice first, and editing as a mode

**What to build:** the app opens practising: the browser, the desk (name, bar ruler, sheet, clean runs) and the inspector, with no editor. **Edit** in the header enters editing; **Done editing** (in the selection colour) leaves it. Esc leaves editing too.

- `editing` is app state, not a device setting: the app always opens practising.
- `practiceView` and `editorCollapsed` are removed with their toggle, the P key and the bar-tabs arrow. A stored value is ignored.
- Entering editing never moves the sheet: the bar editor opens below it, and the sheet shrinks only if the window is too short.
- A built-in exercise's Edit says "Copy to Library to edit", as the read-only notice does now.

**Blocked by:** 01

**Status:** needs-triage

- [ ] Edit / Done editing, Esc
- [ ] Practice view and the collapsible editor removed; `deviceSettingsFrom` drops their fields; tests
- [ ] CONTEXT.md: **Editing**; **Practice view** removed
