import { useState } from "react";
import {
  useGetAllOrdersQuery,
  useUpdateOrderStatusMutation,
} from "../../redux/api/orderApi";
import { useSocket } from "../../socket/SocketProvider";

const STATUS_FILTERS = [
  "all",
  "pending",
  "confirmed",
  "sent_to_kitchen",
  "preparing",
  "ready",
  "served",
  "completed",
];

const WAITER_ACTIONS = {
  pending: { nextStatus: "confirmed", label: "Confirm Order", color: "bg-orange-600 hover:bg-orange-700" },
  confirmed: { nextStatus: "sent_to_kitchen", label: "Send to Kitchen", color: "bg-blue-600 hover:bg-blue-700" },
  ready: { nextStatus: "served", label: "Mark Served", color: "bg-green-600 hover:bg-green-700" },
  served: { nextStatus: "completed", label: "Complete Order", color: "bg-gray-900 hover:bg-gray-800" },
};

const STATUS_BADGE = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-blue-100 text-blue-700",
  sent_to_kitchen: "bg-indigo-100 text-indigo-700",
  preparing: "bg-purple-100 text-purple-700",
  ready: "bg-green-100 text-green-700",
  served: "bg-teal-100 text-teal-700",
  completed: "bg-gray-100 text-gray-700",
  cancelled: "bg-red-100 text-red-700",
};

function WaiterOrders() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [actionError, setActionError] = useState("");

  const socketState = useSocket();
  const connected = Boolean(socketState?.connected);

  const queryParams =
    statusFilter !== "all" ? { status: statusFilter } : undefined;

  const { data, isLoading, isError, refetch } = useGetAllOrdersQuery(
    queryParams,
    {
      pollingInterval: connected ? 60000 : 5000,
      refetchOnFocus: true,
      refetchOnReconnect: true,
    }
  );

  const [updateOrderStatus, { isLoading: isUpdating }] =
    useUpdateOrderStatusMutation();

  const orders = data?.orders || [];

  const handleStatusChange = async (orderId, nextStatus) => {
    setActionError("");
    try {
      await updateOrderStatus({ id: orderId, status: nextStatus }).unwrap();
    } catch (error) {
      setActionError(error?.data?.message || "Unable to update order status");
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Order Management</h1>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition-colors ${
              statusFilter === status
                ? "bg-orange-600 text-white"
                : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {status.replaceAll("_", " ")}
          </button>
        ))}
      </div>

      {actionError && (
        <p className="text-sm font-medium text-red-600">{actionError}</p>
      )}

      {isLoading && (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
          Loading orders...
        </div>
      )}

      {isError && (
        <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-red-600">
            Unable to load orders.
          </p>
          <button
            type="button"
            onClick={refetch}
            className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && orders.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
          No orders found.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {orders.map((order) => {
          const action = WAITER_ACTIONS[order.orderStatus];

          return (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-gray-900">
                    {order.orderNumber}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Table {String(order.table?.tableNumber ?? "--").padStart(2, "0")} ·{" "}
                    {order.guest?.name || "Guest"}
                  </p>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                    STATUS_BADGE[order.orderStatus] || "bg-gray-100 text-gray-700"
                  }`}
                >
                  {order.orderStatus.replaceAll("_", " ")}
                </span>
              </div>

              <div className="space-y-1.5 border-t border-b border-gray-100 py-3">
                {(order.items || []).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-gray-800">
                      {item.quantity} × {item.name}
                    </span>
                    <span className="text-xs text-gray-500 capitalize">
                      {item.status.replaceAll("_", " ")}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-gray-900">
                  ₹{Number(order.totalAmount).toFixed(2)}
                </span>

                {action ? (
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() =>
                      handleStatusChange(order.id, action.nextStatus)
                    }
                    className={`px-4 py-2 rounded-xl text-xs font-semibold text-white disabled:opacity-50 ${action.color}`}
                  >
                    {action.label}
                  </button>
                ) : (
                  <span className="text-xs text-gray-400">
                    {["sent_to_kitchen", "preparing"].includes(order.orderStatus)
                      ? "In kitchen"
                      : "No action needed"}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default WaiterOrders;
