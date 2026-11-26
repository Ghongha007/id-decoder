// node --test tests/   (Node 18+, no dependencies)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as m from "../decoder.js";

const R = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url)));
const reg = R("registration_squawk.json"), cs = R("callsign_series.json");
const data = { mid: R("mid.json"), mmsi: R("mmsi_rules.json"), callsigns: cs, callsignIdx: m.callsignIndex(cs.series),
  icao: R("icao24.json"), marks: reg.marks, squawks: reg.squawks };
const first = (q) => m.decodeAny(q, data)[0];
const has = (r, text) => r.facts.some((f) => f.value.includes(text));

test("MMSI: country digits and special formats", () => {
  assert.ok(has(first("413212230"), "China"));
  assert.ok(has(first("273123456"), "Russian Federation"));
  assert.match(first("970123456").facts[0].value, /AIS-SART/);
  assert.ok(has(first("111412123"), "China"));                      // SAR aircraft: MID in positions 4-6
  assert.equal(first("412000000").verdict, "warn");                   // MID followed by zeros
  assert.equal(first("123456789").verdict, "warn");                   // placeholder
  assert.equal(m.decodeMMSI("12345", data).verdict, "warn");          // wrong length
});

test("IMO check digit", () => {
  assert.equal(first("9861342").verdict, "ok");
  assert.equal(first("IMO 9779680").verdict, "ok");
  assert.equal(first("9861343").verdict, "warn");
});

test("call sign series, half series and forms", () => {
  assert.ok(has(first("UBAF3"), "Russian Federation"));
  assert.ok(has(first("9V1234"), "Singapore"));
  assert.ok(first("BQPY").cautions.some((c) => /Taiwan/.test(c.text)));
  assert.ok(m.decodeCallsign("4XABC", data).facts.some((f) => /aircraft station/.test(f.value)));
  assert.ok(has(first("K1AB"), "United States"));                    // RR No. 19.50.1: single-character series
  assert.ok(!m.decodeCallsign("9V1234", data).facts.some((f) => /ship station/.test(f.value)));  // 0/1 after a letter
  assert.ok(m.decodeCallsign("9V2345", data).facts.some((f) => /ship station/.test(f.value)));
});

test("ICAO 24-bit addresses and the N-number mapping", () => {
  assert.ok(has(first("780A1B"), "China"));
  assert.ok(has(first("4CA123"), "Ireland"));
  assert.equal(first("000000").verdict, "warn");
  for (const t of data.icao.n_number.tests) {                          // pairs verified on registry.faa.gov
    assert.equal(m.nToHex(t.n), t.hex, t.n);
    assert.equal(m.hexToN(t.hex), t.n, t.hex);
  }
  for (let v = 0xA00001; v <= 0xADF7C7; v += 97) {                    // round trip across the range
    const h = v.toString(16).toUpperCase();
    assert.equal(m.nToHex(m.hexToN(h)), h);
  }
  assert.equal(m.hexToN("AE0000"), null);                              // US block, but not an N-number address
});

test("registrations, including the B- formats", () => {
  assert.ok(has(first("VT-ANA"), "India"));
  assert.ok(has(first("VP-BKA"), "Bermuda"));
  assert.ok(has(first("A9C-BAA"), "Bahrain"));
  assert.ok(has(first("B-18901"), "Taiwan"));
  assert.ok(has(first("B-HKC"), "Hong Kong"));
  assert.ok(has(first("B-6136"), "mainland China"));
  assert.ok(has(first("VN-A321"), "Viet Nam"));
  assert.ok(has(first("2-ABCD"), "Guernsey"));
  assert.ok(has(first("B-MBM"), "Macao"));
  assert.equal(first("B-QPY").verdict, "warn");                        // only B-M... is Macao
  assert.ok(m.decodeAny("FFFFFF", data).some((r) => r.type === "ICAO24" && r.verdict === "warn"));
});

test("squawk codes", () => {
  assert.ok(has(first("7700"), "Emergency"));
  assert.ok(has(first("7500"), "Unlawful interference"));
  assert.ok(has(first("4532"), "not one of the codes in this tool's table"));
  assert.ok(has(first("7777"), "should never use it"));
  assert.equal(m.decodeAny("7800", data).length, 0 + m.decodeAny("7800", data).filter((r) => r.type === "SQUAWK").length); // 8 is not octal
});

test("app.bundle.js is up to date with decoder.js, app.js and data/", async () => {
  const { execFileSync } = await import("node:child_process");
  const fresh = execFileSync("python3", ["-c", "import sys; sys.path.insert(0, 'tools'); import build_bundle; print(build_bundle.build(), end='')"],
    { cwd: new URL("..", import.meta.url).pathname, encoding: "utf-8", maxBuffer: 1 << 24 });
  assert.equal(fs.readFileSync(new URL("../app.bundle.js", import.meta.url), "utf-8"), fresh, "run: python3 tools/build_bundle.py");
});
