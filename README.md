# id-decoder

Paste a ship or aircraft identifier and see what it tells you, and what it doesn't. Every answer cites its source,
mostly official ITU, ICAO and FAA tables, and the limits that go with it.

**Try it in your browser:** [huggingface.co/spaces/Ghongha007/id-decoder](https://huggingface.co/spaces/Ghongha007/id-decoder).
Nothing you type leaves the page.

| Identifier | Example | What it tells you |
|---|---|---|
| MMSI | `413212230` | The kind of station (ship, coast station, search-and-rescue aircraft, AIS-SART, aid to navigation…) and the country of its Maritime Identification Digits. Flags placeholder and suspicious numbers. |
| IMO number | `9861342` | Whether the check digit is valid. |
| Call sign | `BQPY` | Which country the ITU allocated the series to, and whether its form fits a ship or an aircraft call sign. |
| ICAO hex address | `780A1B` | Which State the address block belongs to; for US addresses, the N-number it maps to. |
| US N-number | `N628TS` | The ICAO hex address it maps to. |
| Aircraft registration | `B-18901` | The State of the nationality mark, including the B- formats of mainland China, Hong Kong, Macao and Taiwan. |
| Squawk code | `7700` | Whether the code has a fixed meaning worldwide (7500, 7600, 7700, and 7400 for drones) or only in some airspace. |

When an input fits more than one kind of identifier (`9V2345` could be a Singapore ship's call sign or a Singapore
aircraft registration), every reading is shown.

## What it can't tell you

An identifier shows how a number was formed and which State it was allocated to. It does not show which ship or
aircraft is using it, or who owns or operates it:

- MMSIs and squawk codes are typed in by hand; MMSIs are copied, shared and spoofed.
- A country block or nationality mark shows the State of registry, not the operator. Aircraft are often registered
  abroad, and military aircraft usually carry serials, not civil registrations.
- A valid IMO check digit only means the number is well formed.

Check several identifiers together against official registers: ITU MARS for ships' radio identities, IMO GISIS or
Equasis for IMO numbers, and national aircraft registers.

## Where the data comes from

The tables are in [`data/`](data), each with its source, retrieval date and a note on how it was checked.

| File | Source | Checked against |
|---|---|---|
| `mid.json` | ITU, Table of Maritime Identification Digits (292 MIDs) | Wikipedia's copy of the table |
| `mmsi_rules.json` | Recommendation ITU-R M.585-10 (04/2026); warning signs from Global Fishing Watch, Oceana and the US Coast Guard | Each warning sign against the source it cites |
| `callsign_series.json` | ITU, Table of international call sign series (Radio Regulations Appendix 42) and Article 19 | The 2024 Radio Regulations |
| `icao24.json` | ICAO Annex 10 Vol. III Table 9-1, to Amendment 92 (196 blocks); FAA N-number mapping | An older ICAO edition, dump1090 and tar1090; FAA Aircraft Registry entries |
| `registration_squawk.json` | ICAO, Aircraft Nationality Marks (1 June 2026), with Hong Kong, Macao and Taiwan regulations for the B- formats; SERA.13005, ICAO Annex 10 Vol IV and FAA AIM 4-1-20 for squawks | Marks: FAA JO 7340.2. Squawks: none beyond the cited texts |

A few answers rely on a named secondary source where no official one is open (for example Wikipedia for
mainland China's B- format and Viet Nam's VN- marks); those answers say so. Where sources disagree, the tool says so: the ITU allocates all B call signs to China while stations in Taiwan use some
of them, and ICAO lists XV for Viet Nam while its aircraft are registered VN-.

No military address ranges or other community lists are included, because no official source publishes them.

## Use it in code

`decoder.js` is a dependency-free module that runs in the browser and in Node 18+:

```js
import { callsignIndex, decodeAny } from "./decoder.js";
// load the five JSON files from data/ into `data` (see app.js), then:
decodeAny("413212230", data);   // -> [{ type: "MMSI", verdict, facts: [{ label, value, source }], cautions: [...] }]
```

## Building the page

The page loads one plain script, `app.bundle.js`, which holds `decoder.js`, `app.js` and the tables in `data/`. That way
it makes no further requests, so it also works inside sandboxed frames (such as a Hugging Face Space). After changing
any of those files, rebuild it:

```
python3 tools/build_bundle.py
```

## Tests

```
node --test tests/
```

The tests cover each identifier type, check that `app.bundle.js` is up to date, the FAA N-number pairs checked on the FAA Aircraft Registry, and a round trip
across the N-number address range.

## Corrections

If a table is out of date or a reading is wrong, please open an issue with a link to the official source.

## Licence

Code: MIT. The tables restate facts from the cited ITU, ICAO and FAA publications, with their sources.

Made by [OSINT JOURNO](https://github.com/OSINT-JOURNO).

## Related

- [photo-time-check](https://github.com/Ghongha007/photo-time-check): when could this photo have been taken? Metadata and shadows
- [aircraft-shortlist](https://github.com/Ghongha007/aircraft-shortlist): candidate military aircraft types to compare, from a photo
- [china-state-vessels](https://github.com/OSINT-JOURNO/china-state-vessels): a sourced list of Chinese state-linked vessels, with MMSIs checked in ITU MARS
- [osint-visuals](https://github.com/Ghongha007/osint-visuals): evidence graphics, including ship and flight tracks that flag signal gaps
- [verify-mcp](https://github.com/Ghongha007/verify-mcp): an MCP server with keyless, read-only verification lookups
