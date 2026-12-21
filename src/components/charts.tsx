import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { fmtDate } from "@/lib/format";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const color = (i: number) => COLORS[i % COLORS.length] ?? "var(--chart-1)";
const tooltip = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 10,
    color: "var(--popover-foreground)",
    fontSize: 12,
  },
  labelStyle: { color: "var(--popover-foreground)", fontWeight: 600 },
  itemStyle: { color: "var(--popover-foreground)" },
};
const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false } as const;
const tick = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? fmtDate(v, "d MMM") : String(v));

function NoData() {
  return <p className="flex h-40 items-center justify-center text-sm text-muted-foreground">No data for this period yet.</p>;
}

export interface Series {
  key: string;
  label: string;
}
export function TrendChart({
  data,
  series,
  xKey = "date",
  kind = "line",
  height = 260,
}: {
  data: readonly object[];
  series: Series[];
  xKey?: string;
  kind?: "line" | "bar" | "area";
  height?: number;
}) {
  if (!data.length) return <NoData />;
  const rows = data as object[];
  const common = (
    <>
      <CartesianGrid stroke="var(--border)" vertical={false} />
      <XAxis dataKey={xKey} tickFormatter={tick} minTickGap={24} {...axis} />
      <YAxis width={40} {...axis} />
      <Tooltip labelFormatter={tick} {...tooltip} cursor={{ fill: "var(--muted)", opacity: 0.4 }} />
      {series.length > 1 ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
    </>
  );
  return (
    <ResponsiveContainer width="100%" height={height}>
      {kind === "bar" ? (
        <BarChart data={rows}>
          {common}
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} fill={color(i)} radius={[6, 6, 0, 0]} />
          ))}
        </BarChart>
      ) : kind === "area" ? (
        <AreaChart data={rows}>
          {common}
          {series.map((s, i) => (
            <Area key={s.key} dataKey={s.key} name={s.label} type="monotone" stroke={color(i)} fill={color(i)} fillOpacity={0.18} strokeWidth={2} connectNulls />
          ))}
        </AreaChart>
      ) : (
        <LineChart data={rows}>
          {common}
          {series.map((s, i) => (
            <Line key={s.key} dataKey={s.key} name={s.label} type="monotone" stroke={color(i)} strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
          ))}
        </LineChart>
      )}
    </ResponsiveContainer>
  );
}

export function DonutChart({ data, height = 260 }: { data: { name: string; value: number }[]; height?: number }) {
  const rows = data.filter((d) => d.value > 0);
  if (!rows.length) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={rows} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2} stroke="var(--card)">
          {rows.map((r, i) => (
            <Cell key={r.name} fill={color(i)} />
          ))}
        </Pie>
        <Tooltip {...tooltip} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
