const fs = require("fs");
const LF = String.fromCharCode(10);
const CR = String.fromCharCode(13);

function escStr(v) {
  if (v.indexOf(",") >= 0 || v.indexOf('"') >= 0 || v.indexOf(LF) >= 0 || v.indexOf(CR) >= 0) {
    return '"' + v.replaceAll('"', '""') + '"';
  }
  return v;
}

function escCell(v) {
  return typeof v === "string" ? escStr(v) : String(v);
}

function main() {
  const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const name = fs.readdirSync(inDir)[0];
  const rows = JSON.parse(fs.readFileSync(inDir + "/" + name, "utf8"));

  const colId = new Map();
  const cols = [];
  const root = { next: Object.create(null), col: -1, name: "" };
  const cellsAll = [];
  const rowStart = new Int32Array(rows.length + 1);

  function register(child) {
    let id = colId.get(child.name);
    if (id === undefined) {
      id = cols.length;
      colId.set(child.name, id);
      cols.push(child.name);
    }
    child.col = id;
    return id;
  }

  function walk(obj, node, cells) {
    for (const k in obj) {
      const v = obj[k];
      let child = node.next[k];
      if (child === undefined) {
        child = { next: Object.create(null), col: -1, name: node.name ? node.name + "." + k : k };
        node.next[k] = child;
      }
      if (v !== null && typeof v === "object" && !Array.isArray(v)) {
        walk(v, child, cells);
      } else {
        const id = child.col < 0 ? register(child) : child.col;
        cells.push(id, v === null ? "" : typeof v === "object" ? JSON.stringify(v) : v);
      }
    }
  }

  for (let i = 0; i < rows.length; i++) {
    rowStart[i] = cellsAll.length;
    walk(rows[i], root, cellsAll);
  }
  rowStart[rows.length] = cellsAll.length;

  const ncols = cols.length;
  const sorted = cols.slice().sort();
  const pos = new Int32Array(ncols);
  for (let p = 0; p < ncols; p++) pos[colId.get(sorted[p])] = p;

  const parts = [];
  const header = new Array(ncols);
  for (let p = 0; p < ncols; p++) header[p] = escStr(sorted[p]);
  parts.push(header.join(",") + LF);

  if (ncols <= 72) {
    const buf = new Array(ncols);
    for (let i = 0; i < rows.length; i++) {
      buf.fill("");
      for (let j = rowStart[i]; j < rowStart[i + 1]; j += 2) {
        buf[pos[cellsAll[j]]] = escCell(cellsAll[j + 1]);
      }
      parts.push(buf.join(",") + LF);
    }
  } else {
    const cap = Math.min(ncols, 2048);
    const commas = new Array(cap + 1);
    commas[0] = "";
    for (let i = 1; i <= cap; i++) commas[i] = commas[i - 1] + ",";
    const run = (n) => (n <= cap ? commas[n] : ",".repeat(n));
    const valAt = new Array(ncols);
    let scratch = new Int32Array(256);
    for (let i = 0; i < rows.length; i++) {
      const start = rowStart[i];
      const n = (rowStart[i + 1] - start) / 2;
      if (n === 0) {
        parts.push(run(ncols - 1), LF);
        continue;
      }
      if (n > scratch.length) scratch = new Int32Array(n * 2);
      const ps = scratch.subarray(0, n);
      for (let j = start, t = 0; t < n; j += 2, t++) {
        const p = pos[cellsAll[j]];
        ps[t] = p;
        valAt[p] = escCell(cellsAll[j + 1]);
      }
      ps.sort();
      let prev = -1;
      for (let t = 0; t < n; t++) {
        const p = ps[t];
        const gap = t === 0 ? p : p - prev;
        if (gap > 0) parts.push(run(gap));
        parts.push(valAt[p]);
        prev = p;
      }
      if (prev < ncols - 1) parts.push(run(ncols - 1 - prev));
      parts.push(LF);
    }
  }

  const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
  const outPath = outDir + "/" + outName;
  const text = parts.join("");
  try {
    fs.writeFileSync(outPath, text);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(outPath, text);
  }
}

main();
