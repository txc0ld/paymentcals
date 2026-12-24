import type { IntegrityManifest, RulePackV1 } from "@paymentcalcs/rule-schema";
import { zDestinationRulePack, type DestinationRulePack } from "./destination-schema";
import { zCrossCountryRulePack, type CrossCountryRulePack } from "./cross-country-schema";
import crossCountry from "./packs/cross-country.json" with { type: "json" };
import destAd from "./packs/dest-ad.json" with { type: "json" };
import destAe from "./packs/dest-ae.json" with { type: "json" };
import destBh from "./packs/dest-bh.json" with { type: "json" };
import destBm from "./packs/dest-bm.json" with { type: "json" };
import destBs from "./packs/dest-bs.json" with { type: "json" };
import destCh from "./packs/dest-ch.json" with { type: "json" };
import destCy from "./packs/dest-cy.json" with { type: "json" };
import destEs from "./packs/dest-es.json" with { type: "json" };
import destGb from "./packs/dest-gb.json" with { type: "json" };
import destGr from "./packs/dest-gr.json" with { type: "json" };
import destHk from "./packs/dest-hk.json" with { type: "json" };
import destIe from "./packs/dest-ie.json" with { type: "json" };
import destIm from "./packs/dest-im.json" with { type: "json" };
import destIt from "./packs/dest-it.json" with { type: "json" };
import destJp from "./packs/dest-jp.json" with { type: "json" };
import destKy from "./packs/dest-ky.json" with { type: "json" };
import destMc from "./packs/dest-mc.json" with { type: "json" };
import destMt from "./packs/dest-mt.json" with { type: "json" };
import destMu from "./packs/dest-mu.json" with { type: "json" };
import destMy from "./packs/dest-my.json" with { type: "json" };
import destNz from "./packs/dest-nz.json" with { type: "json" };
import destPa from "./packs/dest-pa.json" with { type: "json" };
import destPt from "./packs/dest-pt.json" with { type: "json" };
import destQa from "./packs/dest-qa.json" with { type: "json" };
import destSa from "./packs/dest-sa.json" with { type: "json" };
import destSg from "./packs/dest-sg.json" with { type: "json" };
import destSx from "./packs/dest-sx.json" with { type: "json" };
import destTh from "./packs/dest-th.json" with { type: "json" };
import destUsCa from "./packs/dest-us-ca.json" with { type: "json" };
import destUsFl from "./packs/dest-us-fl.json" with { type: "json" };
import destUsNy from "./packs/dest-us-ny.json" with { type: "json" };
import destUy from "./packs/dest-uy.json" with { type: "json" };
import manifest from "../integrity-manifest.json" with { type: "json" };

/**
 * Overseas rules for the relocation calculator. Kept apart from rules-au so
 * the 32 country packs load only on the route that uses them. Every pack is
 * validated at module load, so a malformed pack can never resolve.
 */
export const destinationPacks: DestinationRulePack[] = [
  destAd,
  destAe,
  destBh,
  destBm,
  destBs,
  destCh,
  destCy,
  destEs,
  destGb,
  destGr,
  destHk,
  destIe,
  destIm,
  destIt,
  destJp,
  destKy,
  destMc,
  destMt,
  destMu,
  destMy,
  destNz,
  destPa,
  destPt,
  destQa,
  destSa,
  destSg,
  destSx,
  destTh,
  destUsCa,
  destUsFl,
  destUsNy,
  destUy,
].map((pack) => zDestinationRulePack.parse(pack));

export const crossCountryPack: CrossCountryRulePack = zCrossCountryRulePack.parse(crossCountry);

export const allRelocationPacks: readonly RulePackV1[] = [crossCountryPack, ...destinationPacks];

export const relocationIntegrityManifest: IntegrityManifest = manifest;

export * from "./destination-schema";
export * from "./cross-country-schema";
