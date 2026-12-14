# 08: The bar editor, by selection

**What to build:** in editing, the **bar editor** under the sheet replaces the beat cards and the tool palette.

- One bar: a label column (Snare, Kick, Hands), then a column group per beat with its number and its grid (16ths ▾ / Triplets) as a small menu, four (or three) positions in the snare row, the position names (1 e & a) between the rows, the kick row, and the hands printed under the hits.
- Click an empty position: add a hit and select it. Click a hit: select it (a blue ring). Drag a hit right: set its hold, as now.
- The toolbar over the grid: the bar's number, the sticking pattern box with Fill bar, and Kicks in the gaps.
- Play loops the bar being edited while editing.
- The tool palette, `ToolPalette.tsx` and the long-press hand flip are removed.

**Blocked by:** 04, 07

**Status:** ready-for-agent

- [ ] Bar editor with add, select, hold
- [ ] Toolbar with pattern fill and kicks in gaps
- [ ] Play loops the edited bar
- [ ] Tool palette and long press removed; ADR 0017 marked superseded in its entry
- [ ] CONTEXT.md: **Tool palette** removed, **Grid editor** reworded as the bar editor
