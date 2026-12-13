import { Link } from "react-router-dom";

const orders = [
  {
    id: "ORD-101",
    table: "Table 04",
    items: 4,
    amount: 850,
    status: "Completed",
  },
  {
    id: "ORD-102",
    table: "Table 08",
    items: 2,
    amount: 420,
    status: "Preparing",
  },
  {
    id: "ORD-103",
    table: "Table 02",
    items: 3,
    amount: 650,
    status: "Pending",
  },
  {
    id: "ORD-104",
    table: "Table 11",
    items: 5,
    amount: 1200,
    status: "Completed",
  },
  {
    id: "ORD-105",
    table: "Table 06",
    items: 2,
    amount: 350,
    status: "Cancelled",
  },
];

const statusColors = {
  Completed: "bg-green-100 text-green-700",
  Preparing: "bg-blue-100 text-blue-700",
  Pending: "bg-yellow-100 text-yellow-700",
  Cancelled: "bg-red-100 text-red-700",
};

function RecentOrders() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-lg font-semibold">
          Recent Orders
        </h2>

        <Link
          to="/admin/orders"
          className="text-orange-600 text-sm font-medium"
        >
          View All
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left whitespace-nowrap">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="p-3">Order ID</th>
              <th className="p-3">Table</th>
              <th className="p-3">Items</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>

          <tbody>
            {orders.map((order) => (
              <tr
                key={order.id}
                className="border-b border-gray-100 hover:bg-gray-50"
              >
                <td className="p-3 font-medium">
                  #{order.id}
                </td>

                <td className="p-3">{order.table}</td>

                <td className="p-3">{order.items}</td>

                <td className="p-3">
                  ₹{order.amount.toLocaleString("en-IN")}
                </td>

                <td className="p-3">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}
                  >
                    {order.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default RecentOrders;
