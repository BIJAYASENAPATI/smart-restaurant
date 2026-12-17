const BADGE_STYLES = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-blue-100 text-blue-700",
  sent_to_kitchen: "bg-purple-100 text-purple-700",
  preparing: "bg-orange-100 text-orange-700",
  ready: "bg-teal-100 text-teal-700",
  served: "bg-green-100 text-green-700",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-700",
};

const LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  sent_to_kitchen: "Sent to Kitchen",
  preparing: "Preparing",
  ready: "Ready",
  served: "Served",
  completed: "Completed",
  cancelled: "Cancelled",
};

function OrderStatusBadge({ status }) {
  const style = BADGE_STYLES[status] || "bg-gray-100 text-gray-700";
  const label = LABELS[status] || status;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${style}`}
    >
      {label}
    </span>
  );
}

export default OrderStatusBadge;
