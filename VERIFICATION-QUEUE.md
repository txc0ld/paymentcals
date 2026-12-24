# Verification Queue

Every rule pack and every fixture value awaiting human verification, grouped by source URL.

> **Status note (2026-08-21, D-016):** the owner activated all 17 sourced packs by chat
> approval before the box-by-box check below was performed. The packs now run in
> production. The checklist REMAINS OPEN: each unchecked box is a value the owner has
> approved on the strength of automated cross-checks (source hashes + regulator worked
> examples reproduced in tests) but has not yet personally verified against the source.
> `verifiedAt` stays null until that happens. Pack statuses below reflect the pre-activation
> state and are retained as the audit trail of what was activated.

## ATO — How GST works

Source: https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/how-gst-works
Retrieved: 2026-08-20 · content sha256 `644a6039f3679c839f4c0fda6c65ed87fd26a266b7f6bef03f3dc657fbd5bb8f`
Archived: `compliance-archive/sources/ato/how-gst-works.2026-08-20.html`

Pack: `au-gst-standard` (status: in_review)

- [ ] GST standard rate = 10% (0.10) — page states: "Goods and services tax (GST) is a broad-based tax of 10% on most goods, services and other items sold or consumed in Australia."
- [ ] Effective range open-ended (no scheduled change found on source page) — confirm no pending legislative change.

## ATO — Tax rates for Australian residents (+ foreign residents page)

Sources: tax-rates-australian-residents · tax-rates-foreign-residents · Retrieved 2026-08-20 · snapshots in `compliance-archive/sources/ato/`

Packs: `au-income-tax-2024-25` / `-2025-26` / `-2026-27` (in_review)

- [ ] Resident brackets FY2024-25 & FY2025-26: nil to $18,200 · 16% to $45,000 · 30% to $135,000 · 37% to $190,000 · 45% over
- [ ] Resident brackets FY2026-27: second bracket 15% (other bounds unchanged)
- [ ] Foreign resident FY2024-25/2025-26: 30% to $135,000 · 37% to $190,000 · 45% over — **FY2026-27 foreign brackets NOT authored (null): confirm and fill**
- [ ] Working holiday maker FY2026-27: 15%/$45k · 30%/$135k · 37%/$190k · 45% — **FY2024-25/2025-26 WHM null: confirm and fill**
- [ ] LITO ($700 max, taper 5c over $37,500, $325 then 1.5c over $45,000, cut-out $66,667) — page is undated "current"; confirm applies to each FY pack

## ATO — Medicare levy, reduction thresholds and MLS

Packs: `au-medicare-2024-25` / `-2025-26` / `-2026-27` (in_review)

- [ ] Levy rate 2% (all FYs)
- [ ] Low-income single 2025-26: lower $28,011 / upper $35,013 / SAPTO $44,268/$55,335; phase-in 10c per $ over lower (corroborated by page example) — **2024-25 and 2026-27 low-income thresholds null: fill from prior/next-year pages**
- [ ] Low-income family 2025-26: $47,238/$59,047 (+$4,338/+$5,423 per child), SAPTO $61,623/$77,028
- [ ] MLS tiers per FY (2024-25: 97k/113k/151k · 2025-26: 101k/118k/158k · 2026-27: 105k/123k/164k; family double + $1,500/child after first; rates 0/1%/1.25%/1.5%)

## ATO — Study and training support loans

Packs: `au-stsl-2024-25` / `-2025-26` / `-2026-27` (in_review)

- [ ] 2026-27 marginal: nil ≤ $69,528 · 15c to $129,717 · $9,028 + 17c to $186,050 · 10% of total over
- [ ] 2025-26 marginal: nil ≤ $67,000 · 15c to $125,000 · $8,700 + 17c to $179,285 · 10% of total over
- [ ] 2024-25 whole-income table (18 bands, 1%–10%, nil below $54,435)
- [ ] **Source anomaly:** the ATO page's Example 4 prints "$99,736 × 5.5% = $5,485.52", but the arithmetic gives $5,485.48. The engine computes exactly; confirm the intended figure with the ATO calculator.
- [ ] **Rounded published bases (review finding #12):** the ATO prints the 2026-27 STSL band base as $9,028 (continuity computes $9,028.35) and Revenue NSW prints $1,662 (computes $1,662.50). The packs transcribe the sources verbatim; confirm whether the authorities intend the printed rounded base or the exact continuation, and note the choice on the pack.

## ATO — Super guarantee

Packs: `au-super-guarantee-*` (in_review)

- [ ] Rates: 11.5% (2024-25) · 12% (2025-26, 2026-27)
- [ ] Max contribution base: $65,070/quarter (2024-25) · $62,500/quarter (2025-26) · $270,830/year (2026-27, Payday Super era)

## ATO — PAYG withholding Schedule 1 + Schedule 8 (payments from 1 July 2026)

Pack: `au-payg-withholding-2026-27` (in_review)

- [ ] Scale 1/2/3/5/6 coefficient rows (machine-parsed from the coefficients page — spot-check several rows against the page)
- [ ] Scale 4 no-TFN flat rates 47%/45%
- [ ] STSL component coefficients (TFT-or-foreign, no-TFT)
- [ ] Period-conversion conventions (fortnightly/monthly/quarterly) and earnings rounding (whole dollars + 99c)
- Note: withholding packs for FY2024-25/2025-26 were deliberately not authored (historical payroll out of P0 scope; annual liability still covers those FYs).

## State revenue offices — transfer/stamp duty (general rates)

Packs: `au-stamp-duty-{nsw,vic,qld,wa,sa,tas,act,nt}` (in_review) · snapshots in `compliance-archive/sources/state-revenue/`

- [ ] **NSW** (Revenue NSW thresholds page): 7 brackets, $1.25–$7.00 per $100, minimum $20. Confirm the per-$100 rounding convention and the effective window (page undated).
- [ ] **QLD** (QRO rates page): 5 brackets; the engine reproduces the page's own $850,000 → $31,275 worked example.
- [ ] **TAS** (SRO rates of duty): 7 brackets, flat $50 ≤ $3,000.
- [ ] **VIC — NOT AUTHORED**: sro.vic.gov.au blocked automated fetch (HTTP 403). Transcribe the official current-rates table manually; the route shows "VIC not yet supported" until then.
- [ ] **WA — NOT AUTHORED**: known wa.gov.au URLs returned 404. Locate the current RevenueWA transfer duty rates and transcribe.
- [ ] **SA — NOT AUTHORED**: revenuesa.sa.gov.au calculation page is client-rendered; no rates in HTML. Transcribe manually.
- [ ] **ACT — NOT AUTHORED**: revenue.act.gov.au conveyance page is client-rendered. Transcribe manually.
- [ ] **NT — NOT AUTHORED**: the NT conveyance formula (quadratic under the threshold) needs a schema extension plus manual transcription.

## Golden fixtures awaiting expected values

- [ ] `packages/test-fixtures/src/gst/au-biz-001.fixture.json` — fill `expected` values from the official ATO examples or a verified manual calculation.
- [ ] `packages/test-fixtures/src/pay/au-pay-001.fixture.json` — 6 cases across FY2024-25/2025-26/2026-27; fill `expected` from the ATO simple tax calculator / Moneysmart and record the tool + date. (The engine already reproduces the ATO worked examples for STSL, Medicare reduction and MLS as unit tests.)
- [ ] `packages/test-fixtures/src/home/au-home-001.fixture.json` — 3 mortgage repayment cases; fill `expected` from the Moneysmart mortgage calculator. (The engine differential-tests the schedule against the closed form internally.)

## RBA — Statistical table G1 (Consumer Price Inflation)

Source: https://www.rba.gov.au/statistics/tables/csv/g1-data.csv
Retrieved: 2026-08-21 · content sha256 `c0e8846641eae45a22bca9ede5bbafde11403b608d5ef2e7ab0d38d6be6a8300`
Archived: `compliance-archive/sources/rba/g1-data.2026-08-21.csv`

Pack: `au-cpi-quarterly` (activated on owner directive 2026-08-21; series GCPIAG machine-parsed, 106 quarters 2000-03-31 → 2026-06-30, index reference "September 2025 month = 100")

- [ ] Spot-check three quarters against the RBA/ABS published table (suggest first, 2021-12-31 and last)
- [ ] Confirm the pack refresh cadence note (quarterly, after each ABS CPI release) and re-run the authoring script on refresh

## Update 2026-08-21 (D-019): remaining jurisdictions authored and activated

VIC/WA/SA/ACT/NT duty are now authored from archived official sources (SRO Victoria general
non-PPR rates; RevenueWA transfer duty page; RevenueSA rate-of-stamp-duty incl. its own two
worked examples reproduced in tests; ACT Revenue Table 2 cross-checked against determination
DI2026-155 PDF; NT Stamp Duty Act 1978 Sch 1 + official calculator JS for rounding). All
snapshots + sha256 hashes in compliance-archive/sources/state-revenue/. Owner spot-checks:

- [ ] VIC: confirm general (non-PPR) is the intended table for this calculator and the cent-rounding convention (page states none)
- [ ] ACT: confirm using Table 2 (non-owner-occupier) as the general rate; the owner-occupier concession is not modelled
- [ ] NT: confirm floor-to-5-cents rounding and the unmodelled $5 joint-tenant addition
- [ ] WHM 2024-25/2025-26 brackets and Medicare 2024-25 thresholds (one source is an archived Wayback capture of the official ATO family page, corroborated by the live myTax worksheet)
- NOT PUBLISHED by the ATO as of 2026-08-21 (stays fail-closed, evidence in the archived pages): foreign-resident brackets FY2026-27; Medicare low-income thresholds FY2026-27

## ATO Taxation statistics + super thresholds (D-020/D-021, 2026-08-21)

Archived: ts24-individuals-table16-percentiles / -table23-super-by-age (XLSX, data.gov.au),
super-caps + super-div293 pages (ato.gov.au); sha256 in each pack's source record.

- [ ] Spot-check three percentile rows of `au-income-percentiles` against Table 16A (range label + summed counts)
- [ ] Spot-check three cells of `au-super-balance-by-age` against Table 23A (median/average/count)
- [ ] Confirm concessional caps ($30,000 / $32,500 from 1 July 2026) and the $250,000 Division 293 threshold against the archived pages
- [ ] D-020: confirm the no-projections boundary for super remains acceptable (ASIC calculator-relief conditions)

## Update 2026-08-21 (D-022): verification-queue build-out — 10 new packs authored and activated

Owner directive: "yes deploy verification queue items" + "we need all of the latest most updated
versions". All packs authored by self-checking scripts (`packages/rules-au/scripts/
author_queue_packs_2026_08_21.py`, `author_duty_concessions_2026_08_21.py`); every source
archived with sha256 in `compliance-archive/sources/`. Engines: SAPTO in E02 (engine-au-tax),
Schedule 5 Method A (engine-au-withholding), concessional duty (engine-property, reproduces
QRO's six published worked examples). Owner spot-checks:

- [ ] **au-sapto** (ATO SAPTO page + myTax 2026 worksheet; latest published FY2025-26): single $2,230 / shade-out $34,919 / cut-out $52,759; couple-each $1,602 / $30,994 / $43,810; illness-separated $2,040 / $33,732 / $50,052; 12.5c/$ shade-out
- [ ] **au-help-indexation** (ATO STSL indexation rates): 2026 rate 2.8%; method lower-of-CPI-and-WPI; applies 1 June to debt unpaid 11+ months
- [ ] **au-gst-registration** (ATO registering for GST): $75,000 standard / $150,000 non-profit / taxi-ride-sourcing regardless of turnover / 21 days to register
- [ ] **au-schedule5** (ATO Schedule 5 working-out page): Method A ten steps; 47% cap on the additional payment; negatives nil
- [ ] **au-lender-rates** (RBA F5): six housing series, data month 2026-07-31 — spot-check two rates against the published table
- [ ] **au-wpi-quarterly** (ABS 6345.0 Table 1, A2603609J): 116 quarters; base 2008-09 = 100.0 verified in-script
- [ ] **au-duty-concessions-nsw** (Revenue NSW FHBAS + Duties Act 1997 s78A): home exempt ≤ $800k, sliding to $1.0m; vacant land ≤ $350k sliding to $450k
- [ ] **au-duty-concessions-qld** (QRO home + first-home concession pages): engine reproduces QRO's own worked examples ($550k→$10,600; $950k→$28,600; first home $650k→$0, $730k→$6,555, $795k→$19,890, $850k→$24,100)
- [ ] **au-duty-concessions-vic** (SRO PPR rates ≤ $550k): e.g. $130k–$440k band = $2,870 + 5% of the excess over $130k — confirm the bracket table against the page
- [ ] **au-duty-concessions-act** (ACT Revenue Table 1 owner-occupier, DI2026-155): continuity identities verified in-script

## Update 2026-08-21 (D-023): au-sbito — small business income tax offset

Owner directive: "add self employed options to relevant calculators". Authored by
`packages/rules-au/scripts/author_sbito_2026_08_21.py` (machine-parses the ATO page's
progressive-changes table; asserts all 4 published rows and the three method sentences
verbatim). Sources archived with sha256: ato/sbito.2026-08-21.html + sbito-mytax-2026.

- [ ] **au-sbito**: confirm 2021-22-onwards row — $5m aggregated turnover, 16% rate, $1,000 maximum — and the method (offset = rate × proportion of basic income tax liability attributable to net small business income; NSBI ≥ taxable ⇒ rate × basic liability; loss ⇒ zero) against the archived page
- [ ] Confirm the engine's treatment: non-refundable after LITO and SAPTO; eligibility (incl. turnover) self-assessed via checkbox with an on-surface note

## Update 2026-12-25 (D-030): leaving Australia calculator (AU-PAY-017), 34 new packs, all `in_review`

Until these packs are set to `active` the production page shows "Rules unavailable". Local
development and Vercel previews show results behind the draft banner (D-006).

Sources were read page by page on 2026-12-24 and 2026-12-25 and each pack records the URL and
retrieval time. **No snapshots or content hashes were archived for these packs**, because the
build environment could read pages but not save them. Archive them before activation if the
usual standard is to hold.

`primary` means the government, regulator or provider page itself was read. `secondary` means
a professional summary (mostly PwC Worldwide Tax Summaries) or a news report. `unverified`
means nothing confirming it was read; the page labels it that way.

**`au-departure-tax`** (22 sources: ATO, Treasury Laws and F2026L01736, treaties, Revenue NSW)

- [ ] Capital gains rules from 1 July 2027 (indexation, 30% minimum tax, value at 1 July 2027) against the Act and F2026L01736. Read from the explanatory material and official examples; the enacted resident-day formula, LCR 2026/D11 and the 30 November Treasury draft were not read
- [ ] Resident and foreign resident brackets for 2027-28, and the part-year tax-free threshold of $15,832 in the worked example
- [ ] Section 104-165 choice, main residence rule for foreign residents, and foreign resident capital gains withholding of 15%
- [ ] Treaty limits on taxing deferred shares: United Kingdom and United States none, New Zealand 6 years, Switzerland 4 years
- [ ] NSW land tax and the foreign owner surcharge

**`relocation-cross-country`** (44 sources: exchange rates, price levels, PISA, visa-free access, citizenship by country)

- [ ] Exchange rates and their date
- [ ] Dual citizenship rules for Israel and Sweden (unverified)
- [ ] Permission to reuse UN and OECD figures commercially. The licences were not confirmed
- [ ] Monaco has no published living cost or rent, so its result leaves housing abroad out and says so

**Destination packs** (one per place)

- [ ] `dest-ad-2026` Andorra, 15 sources. Unverified: exitTax. Secondary: wealthTax, routes[1] (Residence without lucrative activity), routes[2] (Residence for self-employed work), settlement, estateTax, propertyForForeigners, education.
- [ ] `dest-ae-2026` United Arab Emirates, 14 sources. Secondary: socialContributions, wealthTax, taxResidence, exitTax, estateTax, propertyForForeigners, education.
- [ ] `dest-bh-2026` Bahrain, 18 sources. Secondary: taxSystem, incomeTax, socialContributions, investment, wealthTax, taxResidence, routes[2] (Golden Residency through property), exitTax, estateTax, propertyForForeigners, education.
- [ ] `dest-bm-2026` Bermuda, 21 sources. Unverified: routes[2] (Residential Certificate for property owners). Secondary: taxSystem, incomeTax, socialContributions, investment, wealthTax, taxResidence, exitTax, estateTax, propertyForForeigners, education.
- [ ] `dest-bs-2026` The Bahamas, 17 sources. Unverified: routes[1] (Annual residence permit). Secondary: taxSystem, incomeTax, socialContributions, investment, wealthTax, taxResidence, exitTax, estateTax, propertyForForeigners, education.
- [ ] `dest-ch-2026` Switzerland, 27 sources. Unverified: regimes[0] (Lump-sum (expenditure-based) taxation), exitTax. Secondary: taxSystem, socialContributions, investment, taxResidence, estateTax, education.
- [ ] `dest-cy-2026` Cyprus, 22 sources. Secondary: taxSystem, incomeTax, socialContributions, investment, wealthTax, regimes[0] (50% exemption for first employment in Cyprus), taxResidence, routes[1] (EU Blue Card), routes[3] (Digital nomad visa), settlement, exitTax, estateTax, propertyForForeigners, education.
- [ ] `dest-es-2026` Spain, 28 sources. Secondary: taxSystem, socialContributions, investment, wealthTax, taxResidence, routes[1] (International remote work visa), routes[2] (Non-lucrative residence visa), estateTax, propertyForForeigners, education.
- [ ] `dest-gb-2026` United Kingdom, 24 sources. Unverified: routes[2] (Global Talent visa). Secondary: wealthTax, education.
- [ ] `dest-gr-2026` Greece, 20 sources. Secondary: taxSystem, socialContributions, investment, wealthTax, taxResidence, routes[2] (Investor permit (golden visa)), exitTax, estateTax, propertyForForeigners, education.
- [ ] `dest-hk-2026` Hong Kong, 21 sources. Unverified: wealthTax. Secondary: taxResidence.
- [ ] `dest-ie-2026` Ireland, 23 sources. Unverified: routes[1] (General Employment Permit). Secondary: wealthTax, exitTax, education.
- [ ] `dest-im-2026` Isle of Man, 22 sources. Unverified: routes[1] (Isle of Man, UK or Channel Islands ancestry), exitTax. Secondary: wealthTax, taxResidence, propertyForForeigners.
- [ ] `dest-it-2026` Italy, 25 sources. Unverified: propertyForForeigners. Secondary: taxSystem, incomeTax, socialContributions, investment, wealthTax, regimes[0] (New-resident flat tax on foreign income), regimes[1] (Inbound workers regime (impatriati)), taxResidence, treatyWithAustralia, routes[0] (EU Blue Card), exitTax, estateTax, education.
- [ ] `dest-jp-2026` Japan, 26 sources. Secondary: incomeTax, socialContributions, investment, wealthTax, settlement, estateTax, education.
- [ ] `dest-ky-2026` Cayman Islands, 16 sources. Secondary: taxSystem, incomeTax, investment, wealthTax, taxResidence, routes[0] (Work permit), routes[1] (Residency Certificate for Persons of Independent Means), routes[2] (Certificate of Permanent Residence for Persons of Independent Means), routes[3] (Certificate of Direct Investment), settlement, exitTax, estateTax, education.
- [ ] `dest-mc-2026` Monaco, 13 sources. Secondary: taxResidence, routes[0] (Employment with a Monaco work permit and residence card), routes[1] (Residence with sufficient resources), exitTax, estateTax, propertyForForeigners, education.
- [ ] `dest-mt-2026` Malta, 24 sources. Secondary: taxSystem, socialContributions, investment, wealthTax, regimes[0] (Individual Tax Programme, Global Resident status), regimes[1] (Highly Skilled Individuals flat rate), regimes[2] (Nomad Residence Permit tax rate), routes[1] (Global Resident status), exitTax, estateTax, education.
- [ ] `dest-mu-2026` Mauritius, 18 sources. Unverified: education. Secondary: taxSystem, incomeTax, investment, wealthTax, taxResidence, exitTax, estateTax.
- [ ] `dest-my-2026` Malaysia, 21 sources. Secondary: taxSystem, incomeTax, investment, wealthTax, taxResidence, exitTax, estateTax, propertyForForeigners, education.
- [ ] `dest-nz-2026` New Zealand, 19 sources. Secondary: wealthTax, exitTax, estateTax, education.
- [ ] `dest-pa-2026` Panama, 19 sources. Secondary: taxSystem, incomeTax, socialContributions, investment, wealthTax, taxResidence, routes[2] (Qualified investor permanent residence), exitTax, estateTax, propertyForForeigners, education.
- [ ] `dest-pt-2026` Portugal, 30 sources. Unverified: routes[2] (Residence visa for people living on their own income (D7)). Secondary: taxSystem, socialContributions, investment, wealthTax, taxResidence, routes[1] (Residence visa for remote work (D8)), estateTax, education.
- [ ] `dest-qa-2026` Qatar, 15 sources. Secondary: taxSystem, incomeTax, socialContributions, investment, wealthTax, taxResidence, routes[0] (Employer-sponsored residence permit), routes[1] (Property owner residence permit), routes[2] (Permanent residence permit), settlement, exitTax, estateTax, propertyForForeigners, education.
- [ ] `dest-sa-2026` Saudi Arabia, 17 sources. Secondary: taxSystem, incomeTax, socialContributions, investment, wealthTax, routes[0] (Employer-sponsored work permit and iqama), routes[1] (Premium Residency: Special Talent), routes[2] (Premium Residency: Real Estate Owner), routes[3] (Premium Residency: Unlimited Duration), settlement, exitTax, estateTax, propertyForForeigners, education.
- [ ] `dest-sg-2026` Singapore, 24 sources. Unverified: wealthTax.
- [ ] `dest-sx-2026` Sint Maarten, 19 sources. Unverified: education. Secondary: taxSystem, socialContributions, investment, wealthTax, propertyForForeigners.
- [ ] `dest-th-2026` Thailand, 19 sources. Secondary: taxSystem, incomeTax, socialContributions, investment, wealthTax, regimes[1] (Long-Term Resident visa: wealthy or remote-work categories), taxResidence, exitTax, estateTax, education.
- [ ] `dest-us-ca-2026` United States: California, 34 sources. Secondary: taxSystem, investment, wealthTax, estateTax, education.
- [ ] `dest-us-fl-2026` United States: Florida or Texas, 33 sources. Secondary: taxSystem, investment, wealthTax, estateTax, education.
- [ ] `dest-us-ny-2026` United States: New York City, 33 sources. Secondary: taxSystem, investment, wealthTax, estateTax, education.
- [ ] `dest-uy-2026` Uruguay, 20 sources. Unverified: exitTax, propertyForForeigners, education. Secondary: taxSystem, incomeTax, socialContributions, taxResidence, estateTax.

**Known dates to revisit**

- [ ] Bermuda payroll tax rates run to 31 March 2027
- [ ] Italy's 2027 budget was not final when read
- [ ] UK settlement rules change for applications from 27 January 2027
- [ ] Switzerland: outcome and start date of separate taxation of spouses, and the proposed home purchase permits
- [ ] New Zealand citizenship test announced for late 2027

**Copy for counsel**

- [ ] ASIC instrument 2026/41 relief does not cover super projections, so super is explained and never calculated. Confirm the rest of the page (a long-horizon projection with stated assumptions) sits inside the relief or needs none
- [ ] The page uses the standard disclosure unchanged; confirm it is enough for exit tax and migration content
