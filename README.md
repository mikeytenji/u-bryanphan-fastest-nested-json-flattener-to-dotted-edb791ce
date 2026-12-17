# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun competition](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/mikeytenji/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/mikeytenji/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Flattens a JSON array of objects into one deterministic CSV table:
nested plain objects become dotted column names, arrays stay compact
JSON strings, null and missing fields are empty cells, columns are
sorted in JavaScript's default string order, and fields are quoted
only when they contain a comma, quote, LF or CR. Reads the single
`<id>.in` file in `MAKEFUN_INPUT_DIR` (fallback `/input`) and writes
`<id>.out` in `MAKEFUN_OUTPUT_DIR` (fallback `/output`), every line
ending with one LF. Node.js standard library only; `main.ts` is a
one-line CommonJS trampoline into `main.cjs`.

## Algorithm

- `JSON.parse` does the decoding in native code, escapes included,
  instead of a hand-written scanner re-implementing it in JavaScript.
- Column paths are interned in a trie keyed by each path segment, so
  a repeated nested path is a chain of Map lookups rather than a
  fresh dotted-string build and hash for every cell. The dotted name
  is built once per trie node, and a name registry merges a dotted
  key with the nested path that spells the same column. Empty
  objects contribute no column; a null still names its column.
- Each row is stored as a flat list of column-id/value pairs. After
  the columns are sorted once, narrow tables are emitted through a
  reused dense row buffer, while wide sparse tables sort each row's
  few cells by column position and emit comma runs for the empty
  stretches instead of materialising hundreds of empty slots.
- Quoting checks are plain `indexOf` scans, and the whole table is
  assembled from line pieces in one final join.
