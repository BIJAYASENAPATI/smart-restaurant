import { useMemo, useState } from "react";
import { RefreshCw, Search, ShoppingBag } from "lucide-react";
import { useGetAllOrdersQuery } from "../../redux/api/orderApi";
import OrderStatusBadge from "../../components/admin/OrderStatusBadge";
import OrderDetailsModal from "../../components/admin/OrderDetailsModal";

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "sent_to_kitchen", label: "Sent to Kitchen" },
  { value: "preparing", label: "Preparing" },
  { value: "ready", label: "Ready" },
  { value: "served", label: "Served" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function OrderManagement() {
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [tableFilter, setTableFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const { data, isLoading, isError, refetch } = useGetAllOrdersQuery(
    statusFilter ? { status: statusFilter } : undefined,
    {
      pollingInterval: 5000,
      refetchOnFocus: true,
    }
  );

  const orders = data?.orders || [];

  const totalCount = orders.length;
  const pendingCount = orders.filter((o) => o.orderStatus === "pending").length;
  const preparingCount = orders.filter(
    (o) => o.orderStatus === "preparing"
  ).length;
  const readyCount = orders.filter((o) => o.orderStatus === "ready").length;

  const tableNumbers = useMemo(() => {
    const nums = new Set();
    orders.forEach((o) => {
      if (o.table?.tableNumber) nums.add(o.table.tableNumber);
    });
    return [...nums].sort((a, b) => a - b);
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      if (tableFilter && String(order.table?.tableNumber) !== tableFilter) {
        return false;
      }

      if (dateFilter) {
        const orderDate = new Date(order.createdAt).toISOString().slice(0, 10);
        if (orderDate !== dateFilter) return false;
      }

      if (!query) return true;

      const orderNum = (order.orderNumber || "").toLowerCase();
      const guestName = (order.guest?.name || "").toLowerCase();
      const tableNum = String(order.table?.tableNumber || "");

      return (
        orderNum.includes(query) ||
        guestName.includes(query) ||
        tableNum.includes(query)
      );
    });
  }, [orders, search, tableFilter, dateFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Order Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage and track restaurant orders
          </p>
        </div>

        <button
          type="button"
          onClick={refetch}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-sm font-medium text-gray-700"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">Total</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{totalCount}</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">Pending</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {pendingCount}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">Preparing</p>
          <p className="text-2xl font-bold text-orange-600 mt-1">
            {preparingCount}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">Ready</p>
          <p className="text-2xl font-bold text-green-600 mt-1">
            {readyCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search orders..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-orange-500"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={tableFilter}
          onChange={(e) => setTableFilter(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-orange-500"
        >
          <option value="">All Tables</option>
          {tableNumbers.map((num) => (
            <option key={num} value={String(num)}>
              Table {String(num).padStart(2, "0")}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
        />
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-gray-500">
          Loading orders...
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-red-600 font-medium">Failed to load orders.</p>
          <button
            type="button"
            onClick={refetch}
            className="px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-medium"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty */}
      {!isLoading && !isError && filteredOrders.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center space-y-2">
          <ShoppingBag className="mx-auto text-gray-400" size={32} />
          <p className="text-gray-700 font-medium">No orders found</p>
          <p className="text-sm text-gray-500">
            Customer orders placed from dining tables will appear here.
          </p>
        </div>
      )}

      {/* Orders Table */}
      {!isLoading && !isError && filteredOrders.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-gray-50 text-gray-500 border-b border-gray-200">
                <tr>
                  <th className="p-3.5">Order</th>
                  <th className="p-3.5">Table</th>
                  <th className="p-3.5">Guest</th>
                  <th className="p-3.5">Items</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Amount</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                  >
                    <td className="p-3.5 font-semibold text-gray-900">
                      {order.orderNumber?.slice(0, 12) || `#${order.id}`}
                    </td>

                    <td className="p-3.5 text-gray-700">
                      {order.table?.tableNumber
                        ? String(order.table.tableNumber).padStart(2, "0")
                        : "--"}
                    </td>

                    <td className="p-3.5 text-gray-700">
                      {order.guest?.name || "Guest"}
                    </td>

                    <td className="p-3.5 text-gray-600">
                      {order.items?.length || 0}
                    </td>

                    <td className="p-3.5">
                      <OrderStatusBadge status={order.orderStatus} />
                    </td>

                    <td className="p-3.5 font-semibold text-gray-900">
                      ₹{Number(order.totalAmount).toFixed(2)}
                    </td>

                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrder(order);
                        }}
                        className="text-orange-600 hover:text-orange-700 font-medium text-xs"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <OrderDetailsModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}

export default OrderManagement;
