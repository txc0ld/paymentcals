/**
 * Canonical site identity. www.paymentcalcs.com.au is the single canonical
 * host (owner decision 2026-08-21): the .com.au ccTLD carries the Australian
 * geo signal; paymentcalcs.com and every other host 308-redirect here so
 * search equity consolidates on one origin.
 */
export const SITE_URL = "https://www.paymentcalcs.com.au";
export const SITE_NAME = "PaymentCalcs";

/**
 * Date the site's page copy or metadata last changed (ISO date). Feeds the
 * sitemap's lastModified for pages whose freshness is not pack-driven.
 * Bump it when a release changes titles, descriptions, FAQ or page copy —
 * a stale value only delays recrawl; a fabricated one erodes trust.
 */
export const CONTENT_UPDATED_AT = "2026-12-25";

/** The privacy page changes on its own schedule; bump this when its copy does. */
export const PRIVACY_UPDATED_AT = "2026-09-05";
