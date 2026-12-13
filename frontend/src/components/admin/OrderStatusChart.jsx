import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const orderData = [
  { name: "Completed", value: 70, color: "#22c55e" },
  { name: "Preparing", value: 15, color: "#3b82f6" },
  { name: "Pending", value: 8, color: "#f59e0b" },
  { name: "Cancelled", value: 5, color: "#ef4444" },
];

function OrderStatusChart() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm min-w-0">
      <h2 className="text-lg font-semibold">
        Order Status
      </h2>

      <p className="text-sm text-gray-500 mb-5">
        Today's order distribution
      </p>

      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={orderData}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="45%"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={3}
            >
              {orderData.map((item) => (
                <Cell
                  key={item.name}
                  fill={item.color}
                />
              ))}
            </Pie>

            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default OrderStatusChart;
