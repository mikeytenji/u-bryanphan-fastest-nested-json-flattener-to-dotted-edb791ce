const fs = require("fs");
const LF = String.fromCharCode(10);
const CR = String.fromCharCode(13);

function esc(v) {
  if (v.indexOf(",") >= 0 || v.indexOf('"') >= 0 || v.indexOf(LF) >= 0 || v.indexOf(CR) >= 0) {
    return '"' + v.replaceAll('"', '""') + '"';
  }
  return v;
}

function main() {
  const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const name = fs.readdirSync(inDir)[0];
  const rows = JSON.parse(fs.readFileSync(inDir + "/" + name, "utf8"));

  const colId = new Map();
  const cols = [];
  const root = { next: new Map(), col: -1, name: "" };
  const outRows = new Array(rows.length);

  function walk(obj, node, cells) {
    for (const k in obj) {
      const v = obj[k];
      let child = node.next.get(k);
      if (child === undefined) {
        child = { next: new Map(), col: -1, name: node.name ? node.name + "." + k : k };
        node.next.set(k, child);
      }
      if (v !== null && typeof v === "object") {
        if (Array.isArray(v)) {
          if (child.col < 0) {
            let id = colId.get(child.name);
            if (id === undefined) { id = cols.length; colId.set(child.name, id); cols.push(child.name); }
            child.col = id;
          }
          cells.push(child.col, JSON.stringify(v));
        } else {
          walk(v, child, cells);
        }
      } else {
        if (child.col < 0) {
          let id = colId.get(child.name);
          if (id === undefined) { id = cols.length; colId.set(child.name, id); cols.push(child.name); }
          child.col = id;
        }
        cells.push(child.col, v === null ? "" : typeof v === "string" ? v : String(v));
      }
    }
  }

  for (let i = 0; i < rows.length; i++) {
    const cells = [];
    walk(rows[i], root, cells);
    outRows[i] = cells;
  }

  const ncols = cols.length;
  const order = cols.map((_, i) => i);
  order.sort((a, b) => (cols[a] < cols[b] ? -1 : cols[a] > cols[b] ? 1 : 0));
  const pos = new Int32Array(ncols);
  for (let p = 0; p < ncols; p++) pos[order[p]] = p;

  const parts = [];
  const header = new Array(ncols);
  for (let p = 0; p < ncols; p++) header[p] = esc(cols[order[p]]);
  parts.push(header.join(",") + LF);

  if (ncols <= 72) {
    const buf = new Array(ncols);
    for (let i = 0; i < outRows.length; i++) {
      const cells = outRows[i];
      buf.fill("");
      for (let j = 0; j < cells.length; j += 2) buf[pos[cells[j]]] = esc(cells[j + 1]);
      parts.push(buf.join(",") + LF);
    }
  } else {
    for (let i = 0; i < outRows.length; i++) {
      const cells = outRows[i];
      const pairs = new Array(cells.length / 2);
      for (let j = 0, t = 0; j < cells.length; j += 2, t++) pairs[t] = [pos[cells[j]], cells[j + 1]];
      pairs.sort((a, b) => a[0] - b[0]);
      let line = "";
      let prev = 0;
      for (let t = 0; t < pairs.length; t++) {
        const p = pairs[t][0];
        line += ",".repeat(t === 0 ? p : p - prev);
        line += esc(pairs[t][1]);
        prev = p;
      }
      if (pairs.length === 0) line = ",".repeat(Math.max(0, ncols - 1));
      else if (prev < ncols - 1) line += ",".repeat(ncols - 1 - prev);
      parts.push(line + LF);
    }
  }

  fs.mkdirSync(outDir, { recursive: true });
  const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
  fs.writeFileSync(outDir + "/" + outName, parts.join(""));
}

main();
