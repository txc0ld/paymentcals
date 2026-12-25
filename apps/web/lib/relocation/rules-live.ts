import { crossCountryPack, destinationPacks } from "@paymentcalcs/rules-relocation";
import { departureTaxPack } from "@paymentcalcs/rules-au";

/**
 * True once the owner has signed off the rules this page needs to answer.
 * Until then the production page can only say "Rules unavailable", so it is
 * kept out of search results and the sitemap.
 */
export const relocationRulesLive: boolean =
  departureTaxPack.status === "active" &&
  crossCountryPack.status === "active" &&
  destinationPacks.some((pack) => pack.status === "active");
