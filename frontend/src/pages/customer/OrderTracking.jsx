import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ChefHat } from "lucide-react";
import { useGetGuestOrderByIdQuery } from "../../redux/api/orderApi";
import OrderTimeline from "../../components/customer/OrderTimeline";
import { useSocket } from "../../socket/SocketProvider";
import SocketStatus from "../../components/SocketStatus";

function OrderTracking() {
  const { id } = useParams();
  const socketState = useSocket();
  const connected = Boolean(socketState?.connected);

  const { data, isLoading, isError, refetch } = useGetGuestOrderByIdQuery(id, {
    pollingInterval: connected ? 60000 : 5000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const order = data?.order;

  if (isLoading) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-sm text-gray-500">
        Loading order status...
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="bg-white border border-red-200 rounded-2xl p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-red-600">
          Unable to load order details.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={refetch}
            className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold"
          >
            Retry
          </button>
          <Link
            to="/orders"
            className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700"
          >
            My Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={16} />
          My Orders
        </Link>
        <SocketStatus className="text-gray-700" />
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-5">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-100">
          <div>
            <h1 className="text-lg font-bold text-gray-900">
              Track your order
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {order.orderNumber?.slice(0, 12)} · Table{" "}
              {order.table?.tableNumber
                ? String(order.table.tableNumber).padStart(2, "0")
                : "--"}
            </p>
          </div>

          <ChefHat size={22} className="text-orange-600 shrink-0" />
        </div>

        <OrderTimeline
          currentStatus={order.orderStatus}
          cancellationReason={order.cancellationReason}
        />

        <div className="pt-4 border-t border-gray-100 space-y-3">
          <h2 className="text-sm font-bold text-gray-900">Ordered Items</h2>

          {(order.items || []).map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between text-sm gap-3"
            >
              <div>
                <p className="font-medium text-gray-900">
                  {item.name} × {item.quantity}
                </p>
                {item.customization?.length > 0 && (
                  <p className="text-xs text-gray-500">
                    {item.customization.map((opt) => opt.name).join(", ")}
                  </p>
                )}
                {item.instructions && (
                  <p className="text-xs text-orange-600 italic">
                    “{item.instructions}”
                  </p>
                )}
              </div>

              <span className="font-semibold text-gray-900 shrink-0">
                ₹{Number(item.lineTotal).toFixed(2)}
              </span>
            </div>
          ))}

          {order.instructions && (
            <div className="rounded-xl bg-orange-50 border border-orange-100 p-3 text-xs text-gray-700">
              <span className="font-semibold">Note:</span> {order.instructions}
            </div>
          )}

          <div className="pt-3 border-t border-gray-100 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>₹{Number(order.subtotal).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Tax ({Number(order.taxRate)}%)</span>
              <span>₹{Number(order.tax).toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-900 pt-1">
              <span>Total Amount</span>
              <span className="text-orange-600">
                ₹{Number(order.totalAmount).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderTracking;
