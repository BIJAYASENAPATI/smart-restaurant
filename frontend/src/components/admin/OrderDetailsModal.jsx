import { useState } from "react";
import { X } from "lucide-react";
import { useGetMeQuery } from "../../redux/api/authApi";
import {
  useCancelOrderMutation,
  useUpdateOrderStatusMutation,
} from "../../redux/api/orderApi";
import OrderStatusBadge from "./OrderStatusBadge";

const NEXT_ACTION = {
  pending: {
    status: "confirmed",
    label: "Accept Order",
    roles: ["admin", "waiter"],
  },
  confirmed: {
    status: "sent_to_kitchen",
    label: "Send to Kitchen",
    roles: ["admin", "waiter"],
  },
  sent_to_kitchen: {
    status: "preparing",
    label: "Start Preparing",
    roles: ["kitchen"],
  },
  preparing: {
    status: "ready",
    label: "Mark Ready",
    roles: ["kitchen"],
  },
  ready: {
    status: "served",
    label: "Mark Served",
    roles: ["admin", "waiter"],
  },
  served: {
    status: "completed",
    label: "Complete Order",
    roles: ["admin", "waiter"],
  },
};

function OrderDetailsModal({ order, onClose }) {
  const { data: meData } = useGetMeQuery();
  const userRole = meData?.user?.role || "admin";

  const [updateOrderStatus, { isLoading: isUpdating }] =
    useUpdateOrderStatusMutation();
  const [cancelOrder, { isLoading: isCancelling }] =
    useCancelOrderMutation();

  const [showCancelForm, setShowCancelForm] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  if (!order) return null;

  const nextAction = NEXT_ACTION[order.orderStatus];
  const canAdvance =
    nextAction && nextAction.roles.includes(userRole);
  const canCancel =
    ["pending", "confirmed"].includes(order.orderStatus) &&
    ["admin", "waiter"].includes(userRole) &&
    order.paymentStatus === "unpaid";

  const handleStatusUpdate = async (status) => {
    setError("");
    try {
      await updateOrderStatus({
        id: order.id,
        status,
      }).unwrap();
      onClose();
    } catch (err) {
      setError(err?.data?.message || "Unable to update order status");
    }
  };

  const handleCancel = async (e) => {
    e.preventDefault();
    setError("");

    if (reason.trim().length < 2) {
      setError("Please enter a cancellation reason");
      return;
    }

    try {
      await cancelOrder({
        id: order.id,
        reason: reason.trim(),
      }).unwrap();
      setShowCancelForm(false);
      setReason("");
      onClose();
    } catch (err) {
      setError(err?.data?.message || "Unable to cancel order");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {order.orderNumber?.slice(0, 14) || `Order #${order.id}`}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Table{" "}
              {order.table?.tableNumber
                ? String(order.table.tableNumber).padStart(2, "0")
                : "--"}{" "}
              · {order.guest?.name || "Guest"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <OrderStatusBadge status={order.orderStatus} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
              {error}
            </div>
          )}

          <div className="space-y-3">
            {(order.items || []).map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100 last:border-none"
              >
                <div>
                  <p className="font-semibold text-sm text-gray-900">
                    {item.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    Quantity: {item.quantity} · {item.kitchenStation}
                  </p>
                  {item.customization?.length > 0 && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {item.customization.map((opt) => opt.name).join(", ")}
                    </p>
                  )}
                  {item.instructions && (
                    <p className="text-xs text-orange-600 italic mt-0.5">
                      “{item.instructions}”
                    </p>
                  )}
                </div>

                <span className="font-semibold text-sm text-gray-900 shrink-0">
                  ₹{Number(item.lineTotal).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          {order.instructions && (
            <div className="rounded-xl bg-orange-50 border border-orange-100 p-3.5">
              <p className="text-xs font-semibold text-gray-700">
                Cooking instructions
              </p>
              <p className="text-sm text-gray-700 mt-1">{order.instructions}</p>
            </div>
          )}

          {order.cancellationReason && (
            <div className="rounded-xl bg-red-50 border border-red-100 p-3.5">
              <p className="text-xs font-semibold text-red-700">
                Cancellation reason
              </p>
              <p className="text-sm text-red-600 mt-1">
                {order.cancellationReason}
              </p>
            </div>
          )}

          <div className="space-y-2 pt-3 border-t border-gray-200 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>₹{Number(order.subtotal).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Tax ({Number(order.taxRate)}%)</span>
              <span>₹{Number(order.tax).toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-900 text-base pt-1">
              <span>Total amount</span>
              <span>₹{Number(order.totalAmount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs pt-1">
              <span className="text-gray-500">Payment status</span>
              <span className="font-semibold uppercase text-amber-600">
                {order.paymentStatus}
              </span>
            </div>
          </div>

          {showCancelForm ? (
            <form onSubmit={handleCancel} className="space-y-3 pt-2">
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for cancellation..."
                required
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-red-500"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCancelForm(false)}
                  className="flex-1 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isCancelling}
                  className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-medium disabled:opacity-50"
                >
                  {isCancelling ? "Cancelling..." : "Confirm Cancel"}
                </button>
              </div>
            </form>
          ) : (
            (canCancel || canAdvance) && (
              <div className="flex gap-3 pt-2">
                {canCancel && (
                  <button
                    type="button"
                    onClick={() => setShowCancelForm(true)}
                    disabled={isUpdating}
                    className="flex-1 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-sm font-semibold"
                  >
                    Cancel Order
                  </button>
                )}

                {canAdvance && (
                  <button
                    type="button"
                    onClick={() => handleStatusUpdate(nextAction.status)}
                    disabled={isUpdating}
                    className="flex-1 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold disabled:opacity-50"
                  >
                    {isUpdating ? "Updating..." : nextAction.label}
                  </button>
                )}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default OrderDetailsModal;
