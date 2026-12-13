/* SQLite executes in a worker so a long-running query can be stopped. */
"use strict";

importScripts("https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/sql-wasm.js", "./data.js");
const sqlite = initSqlJs({ locateFile: () => "https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/sql-wasm.wasm" });

let seed;
self.onmessage = async ({ data }) => {
  let db;
  let reference;
  try {
    const SQL = await sqlite;
    if (!seed) {
      const initial = new SQL.Database();
      try {
        initial.run(seedSQL);
        seed = initial.export();
      } finally {
        initial.close();
      }
    }
    db = new SQL.Database(seed);
    const results = db.exec(data.sql);
    if (!data.reference) {
      self.postMessage({ results });
      return;
    }
    reference = new SQL.Database(seed);
    const target = reference.exec(data.reference).at(-1);
    const actual = results.at(-1);
    const rowKey = row => JSON.stringify(row.map(value =>
      typeof value === "number" ? Number(value.toPrecision(11)) : value
    ));
    let passed = false;
    if (actual && target && actual.columns.length === target.columns.length) {
      const expectedRows = target.values.map(rowKey);
      const actualRows = actual.values.map(rowKey);
      if (!data.ordered) {
        expectedRows.sort();
        actualRows.sort();
      }
      passed = JSON.stringify(actualRows) === JSON.stringify(expectedRows);
    }
    self.postMessage({ results, passed, expectedRows: target?.values.length, expectedColumns: target?.columns.length });
  } catch (error) {
    self.postMessage({ error: error.message });
  } finally {
    reference?.close();
    db?.close();
  }
};
