
"use client"

import {
  ResponsiveContainer,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Line,
} from "recharts";

interface AttendanceChartProps {
    today: number;
    yesterday: number;
}

export function AttendanceChart({ today, yesterday }: AttendanceChartProps) {
    const data = [
        { name: 'Yesterday', appointments: yesterday },
        { name: 'Today', appointments: today },
    ];
  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis 
            dataKey="name"
            stroke="hsl(var(--muted-foreground))"
          />
          <YAxis 
            allowDecimals={false}
            stroke="hsl(var(--muted-foreground))"
          />
          <Tooltip 
            cursor={{fill: "hsl(var(--muted))"}}
            contentStyle={{
                background: "hsl(var(--background))",
                borderColor: "hsl(var(--border))",
            }}
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="appointments"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            activeDot={{ r: 8 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
