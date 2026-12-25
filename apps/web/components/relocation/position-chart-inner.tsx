"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { shortDollars } from "../../lib/relocation/format";

export interface ChartSeries {
  id: string;
  name: string;
  stroke: string;
  dash?: string;
  width: number;
  values: string[];
}

const tick = { fill: "var(--pc-text-tertiary)", fontFamily: "var(--pc-font-mono)", fontSize: 11 };

export default function PositionChartInner({ series, summary }: { series: ChartSeries[]; summary: string }) {
  const years = series[0]?.values.length ?? 0;
  const points = Array.from({ length: years }, (_, index) => ({
    year: index + 1,
    ...Object.fromEntries(series.map((entry) => [entry.id, Number(entry.values[index])])),
  }));
  return (
    <div className="h-72 w-full" role="img" aria-label={summary}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 20, bottom: 4, left: 4 }}>
          <CartesianGrid stroke="var(--pc-grid-line)" vertical={false} />
          <XAxis dataKey="year" tick={tick} tickLine={false} axisLine={false} tickFormatter={(year: number) => `Yr ${year}`} />
          <YAxis tick={tick} tickLine={false} axisLine={false} width={60} tickFormatter={(value: number) => shortDollars(String(Math.round(value)))} />
          <ReferenceLine y={0} stroke="var(--pc-text)" strokeWidth={1} />
          <Tooltip
            labelFormatter={(year) => `End of year ${String(year)}`}
            formatter={(value, name) => [shortDollars(String(Math.round(Number(value ?? 0))), true), name]}
            contentStyle={{
              background: "var(--pc-surface)",
              border: "1px solid var(--pc-hairline-strong)",
              borderRadius: "0",
              fontFamily: "var(--pc-font-mono)",
              fontSize: "12px",
              color: "var(--pc-text)",
            }}
          />
          {series.map((entry) => (
            <Line
              key={entry.id}
              type="linear"
              dataKey={entry.id}
              name={entry.name}
              stroke={entry.stroke}
              strokeWidth={entry.width}
              {...(entry.dash ? { strokeDasharray: entry.dash } : {})}
              dot={years === 1}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
