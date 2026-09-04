import { ImageResponse } from "next/og";
import { calculatorRegistry, getRegistryEntry } from "@paymentcalcs/calculator-registry";
import { CATEGORY_LABELS } from "../../../components/calculator-directory";

/**
 * Per-calculator social card, statically generated for every registry id.
 * Same STRATA composition as the sitewide card (app/opengraph-image.tsx):
 * near-black canvas, hairline grid, mono wordmark, one accent element. Text
 * comes from the registry only, so nothing user-supplied reaches the image.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return calculatorRegistry.map((entry) => ({ id: entry.id }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = getRegistryEntry(id);
  if (!entry) return new Response("Not found", { status: 404 });
  const category = CATEGORY_LABELS[entry.category] ?? entry.category;
  const long = entry.displayName.length > 26;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0a0a0a",
          backgroundImage:
            "linear-gradient(to right, #1c1c1f 1px, transparent 1px), linear-gradient(to bottom, #1c1c1f 1px, transparent 1px)",
          backgroundSize: "75px 75px",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", width: 22, height: 22, backgroundColor: "#ff1f5b" }} />
            <div style={{ display: "flex", marginLeft: 20, color: "#ffffff", fontSize: 22, fontWeight: 500, letterSpacing: "0.24em" }}>
              PAYMENTCALCS
            </div>
          </div>
          <div style={{ display: "flex", color: "#8a8a92", fontSize: 20, letterSpacing: "0.2em", textTransform: "uppercase" }}>
            {category}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              color: "#ffffff",
              fontSize: long ? 64 : 78,
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              maxWidth: 1000,
            }}
          >
            {entry.displayName}
          </div>
          <div style={{ display: "flex", marginTop: 28, color: "#b4b4bc", fontSize: 26, lineHeight: 1.4, maxWidth: 960 }}>
            {entry.seo.description}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #2a2a2e",
            paddingTop: 28,
            color: "#8a8a92",
            fontSize: 24,
            letterSpacing: "0.06em",
          }}
        >
          <div style={{ display: "flex" }}>Working · Assumptions · Sources · Limitations</div>
          <div style={{ display: "flex", color: "#ff1f5b" }}>paymentcalcs.com.au</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
