import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const revenueData = [
  { day: "Mon", revenue: 12500 },
  { day: "Tue", revenue: 18200 },
  { day: "Wed", revenue: 15400 },
  { day: "Thu", revenue: 21000 },
  { day: "Fri", revenue: 19800 },
  { day: "Sat", revenue: 28000 },
  { day: "Sun", revenue: 24500 },
];

function RevenueChart() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm min-w-0">
      <h2 className="text-lg font-semibold">
        Revenue Overview
      </h2>

      <p className="text-sm text-gray-500 mb-5">
        Weekly restaurant revenue
      </p>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={revenueData}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
            />

            <XAxis dataKey="day" />

            <YAxis
              tickFormatter={(value) => `₹${value / 1000}k`}
            />

            <Tooltip
              formatter={(value) => [
                `₹${Number(value).toLocaleString("en-IN")}`,
                "Revenue",
              ]}
            />

            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#ea580c"
              fill="#ffedd5"
              strokeWidth={3}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default RevenueChart;
