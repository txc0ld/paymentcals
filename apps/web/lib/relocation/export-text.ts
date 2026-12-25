import type { StrategyId } from "@paymentcalcs/engine-relocation";
import { ASSUMPTIONS, COMPONENT_COPY, COMPONENT_ORDER, ITEM_NAMES, NOT_COVERED, STRATEGY_COPY, TREATMENTS, flagText } from "./copy";
import { dollars, monthLabel, signedDollars } from "./format";
import type { MainPayload } from "./protocol";
import type { FormState } from "./state";

/** Plain-text scenario a visitor can read, print or paste into an AI assistant. */
export function scenarioText(data: MainPayload, state: FormState, strategy: StrategyId | "custom"): string {
  const { result, destination } = data;
  const lines: string[] = [];
  const heading = (title: string) => lines.push("", `## ${title}`);
  lines.push(
    `# Leaving Australia for ${destination.name}`,
    "",
    "From the PaymentCalcs leaving Australia calculator. General information, not tax, legal, migration or financial advice.",
    data.draft ? "The rules behind this result are drafts and have not been signed off." : "",
    "All amounts are Australian dollars in today's money.",
  );
  heading("Result");
  lines.push(
    `Leaving compared with staying after ${state.yearsAway} years: ${signedDollars(result.net)}`,
    `Cost of leaving: ${dollars(result.upfrontCost)}`,
    `Average yearly cash difference: ${signedDollars(result.averageBenefit)}`,
    `Ahead of staying from: ${result.breakEvenYear === null ? "not reached" : `year ${result.breakEvenYear}`}`,
  );
  heading("How it adds up");
  for (const id of COMPONENT_ORDER) lines.push(`- ${COMPONENT_COPY[id].name}: ${signedDollars(result.components[id])} (${COMPONENT_COPY[id].help})`);
  heading("Plan");
  lines.push(
    `- Plan: ${STRATEGY_COPY[strategy].name}. ${STRATEGY_COPY[strategy].summary}`,
    `- Leaving at the end of ${monthLabel(state.departure)} for ${state.yearsAway} years`,
    `- Way in: ${data.routes.find((route) => route.id === data.routeId)?.name ?? ""}`,
    `- Tax rules abroad: ${data.regime?.name ?? "ordinary"}`,
  );
  heading("Assets on leaving");
  for (const item of result.exitItems) {
    lines.push(`- ${ITEM_NAMES[item.id]}: ${dollars(item.value)}. ${TREATMENTS[item.treatment]}. Tax now ${dollars(item.tax)}`);
  }
  heading("Year by year");
  lines.push("Year | Tax staying | Tax leaving | Living costs | Cash difference | Position");
  for (const row of result.years) {
    lines.push([row.year, dollars(row.stayTax), dollars(row.leaveTax), signedDollars(row.livingCosts), signedDollars(row.benefit), signedDollars(row.position)].join(" | "));
  }
  if (result.flags.length > 0) {
    heading("Check these");
    for (const flag of result.flags) {
      const text = flagText(flag, destination.name, result.homeTaxAtRisk ? dollars(result.homeTaxAtRisk) : null);
      lines.push(`- ${text.title}. ${text.body}`);
    }
  }
  heading("Entries");
  for (const [key, value] of Object.entries(state)) lines.push(`- ${key}: ${String(value)}`);
  heading("Assumptions");
  for (const group of ASSUMPTIONS) for (const point of group.points) lines.push(`- ${point}`);
  heading("Not covered");
  for (const item of [...NOT_COVERED, ...destination.notModelled]) lines.push(`- ${item}`);
  heading(`Sources for ${destination.name}`);
  for (const source of data.destinationSources) lines.push(`- ${source.authority}, ${source.title}: ${source.url} (read ${source.retrievedAt.slice(0, 10)})`);
  heading("Sources for Australia");
  for (const source of data.australianSources) lines.push(`- ${source.authority}, ${source.title}: ${source.url} (read ${source.retrievedAt.slice(0, 10)})`);
  return `${lines.join("\n")}\n`;
}

export function downloadText(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
