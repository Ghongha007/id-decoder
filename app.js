// id-decoder page: loads the tables, runs decoder.js in the browser, shows the readings. No network use after loading.
import { callsignIndex, decodeAny } from "./decoder.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const link = (s) => /^https?:\/\//.test(s || "") ? `<a href="${esc(s)}" target="_blank" rel="noopener">${esc(s.replace(/^https?:\/\/(www\.)?/, "").split("/")[0])}</a>` : esc(s);
let data = null;

async function load() {
  try {
    // the bundled page (app.bundle.js) carries the tables inline as ID_DATA; the modular version fetches them
    const get = async (f) => (typeof ID_DATA !== "undefined" ? ID_DATA[f] : (await fetch(`data/${f}`)).json());
    const [mid, mmsi, callsigns, icao, rs] = await Promise.all(["mid.json", "mmsi_rules.json", "callsign_series.json", "icao24.json", "registration_squawk.json"].map(get));
    data = { mid, mmsi, callsigns, callsignIdx: callsignIndex(callsigns.series), icao, marks: rs.marks, squawks: rs.squawks };
    $("sources").innerHTML = [
      [`ITU Table of Maritime Identification Digits (${Object.keys(mid.mids).length} MIDs, retrieved ${mid.retrieved})`, mid.source_page || mid.source],
      [`Recommendation ITU-R ${mmsi.version}: maritime identities (MMSI formats)`, mmsi.source],
      [`ITU table of international call sign series, Radio Regulations Appendix 42 (${callsigns.series.length} ranges, retrieved ${callsigns.retrieved})`, callsigns.source],
      [`ICAO Annex 10 Vol. III Table 9-1, allocation of aircraft addresses (${icao.blocks.ranges.length} blocks, to Amendment 92)`, "https://www.bazl.admin.ch/dam/de/sd-web/QQ3WlrAoWJRb/AN10_V3_cons.pdf"],
      ["FAA N-number to Mode S address mapping (checked against the FAA Aircraft Registry)", "https://registry.faa.gov/aircraftinquiry/"],
      [`ICAO Aircraft Nationality Marks, National Emblems and Common Marks (${rs.marks.items.length} entries)`, "https://www.icao.int/sites/default/files/airnavigation/NationalityMarks/Nationality_Marks_en.pdf"],
      ["Squawk codes: EU/UK SERA.13005, ICAO Annex 10 Vol IV (Amendment 92) and FAA AIM 4-1-20", "https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_1.html"],
    ].map(([t, u]) => `<li>${esc(t)}: ${link(u)}</li>`).join("");
    $("status").textContent = "Ready."; $("status").className = "status ok";
    const q = new URLSearchParams(location.search).get("q");
    if (q) { $("q").value = q; run(); }
  } catch (e) { $("status").textContent = "Could not load the tables: " + e.message; $("status").className = "status err"; }
}

function card(r) {
  const tone = { ok: "green", warn: "amber", info: "blue" }[r.verdict] || "grey";
  return `<article class="card tone-${tone}">
    <div class="v-title">${esc(r.title)}: <span class="mono">${esc(r.input)}</span></div>
    <dl>${r.facts.map((f) => `<dt>${esc(f.label)}</dt><dd>${esc(f.value)}${f.source ? `<span class="src">Source: ${link(f.source)}</span>` : ""}</dd>`).join("")}</dl>
    ${r.cautions.length ? `<ul class="cautions">${r.cautions.map((c) => `<li>${esc(c.text)}${c.source ? ` <span class="src">(${link(c.source)})</span>` : ""}</li>`).join("")}</ul>` : ""}
  </article>`;
}

function run() {
  if (!data) return;
  const q = $("q").value.trim();
  if (!q) { $("results").innerHTML = ""; return; }
  const res = decodeAny(q, data, $("kind").value || null);
  $("results").innerHTML = res.length
    ? (res.length > 1 ? `<p class="note">This could be read ${res.length} ways; each is shown below.</p>` : "") + res.map(card).join("")
    : `<article class="card tone-grey"><div class="v-title">Not recognised</div><p>“${esc(q)}” doesn't match the format of any identifier this tool decodes${$("kind").value ? " of the type you chose" : ""}. Check for typing errors, or pick the type from the list.</p></article>`;
  try { history.replaceState(null, "", "?q=" + encodeURIComponent(q)); } catch (_) { /* not allowed in some sandboxed frames */ }
}

$("form").addEventListener("submit", (e) => { e.preventDefault(); run(); });
$("kind").addEventListener("change", run);
document.querySelectorAll(".ex").forEach((b) => b.addEventListener("click", () => { $("q").value = b.textContent; $("kind").value = ""; run(); }));
load();
