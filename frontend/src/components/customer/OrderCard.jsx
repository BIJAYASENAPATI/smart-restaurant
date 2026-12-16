import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

const STATUS_META = {
  pending: { label: "Pending", color: "text-amber-600" },
  confirmed: { label: "Confirmed", color: "text-blue-600" },
  sent_to_kitchen: { label: "Sent to Kitchen", color: "text-purple-600" },
  preparing: { label: "Preparing", color: "text-orange-600" },
  ready: { label: "Ready", color: "text-teal-600" },
  served: { label: "Served", color: "text-green-600" },
  completed: { label: "Completed", color: "text-emerald-700" },
  cancelled: { label: "Cancelled", color: "text-red-600" },
};

function OrderCard({ order }) {
  const statusInfo = STATUS_META[order.orderStatus] || STATUS_META.pending;
  const itemSummary = (order.items || [])
    .map((item) => `${item.name}${item.quantity > 1 ? ` ×${item.quantity}` : ""}`)
    .join(", ");

  const shortOrderNumber = order.orderNumber?.slice(0, 12) || `#${order.id}`;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-bold text-gray-900 text-sm">
            {shortOrderNumber}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date(order.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>

        <span className={`text-xs font-semibold ${statusInfo.color}`}>
          ● {statusInfo.label}
        </span>
      </div>

      <p className="text-sm text-gray-600 line-clamp-2">{itemSummary}</p>

      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
        <span className="font-bold text-gray-900">
          ₹{Number(order.totalAmount).toFixed(2)}
        </span>

        <Link
          to={`/orders/${order.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
        >
          <span>Track Order</span>
          <ChevronRight size={15} />
        </Link>
      </div>
    </div>
  );
}

export default OrderCard;
