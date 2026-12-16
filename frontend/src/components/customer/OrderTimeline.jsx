import { Check, Clock, XCircle } from "lucide-react";

const STEPS = [
  { key: "pending", label: "Order placed" },
  { key: "confirmed", label: "Order confirmed" },
  { key: "sent_to_kitchen", label: "Sent to kitchen" },
  { key: "preparing", label: "Preparing your food" },
  { key: "ready", label: "Food ready" },
  { key: "served", label: "Food served" },
  { key: "completed", label: "Order completed" },
];

function OrderTimeline({ currentStatus, cancellationReason }) {
  if (currentStatus === "cancelled") {
    return (
      <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3">
        <XCircle className="text-red-600 shrink-0 mt-0.5" size={20} />
        <div>
          <p className="font-semibold text-red-700 text-sm">Order Cancelled</p>
          {cancellationReason && (
            <p className="text-xs text-red-600 mt-1">{cancellationReason}</p>
          )}
        </div>
      </div>
    );
  }

  const currentIndex = STEPS.findIndex((s) => s.key === currentStatus);

  return (
    <div className="space-y-1">
      {STEPS.map((step, index) => {
        const isDone = index < currentIndex;
        const isCurrent = index === currentIndex;

        return (
          <div key={step.key} className="flex items-start gap-3">
            <div className="flex flex-col items-center">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  isDone
                    ? "bg-green-600 text-white"
                    : isCurrent
                    ? "bg-orange-600 text-white"
                    : "bg-gray-100 text-gray-400 border border-gray-200"
                }`}
              >
                {isDone ? (
                  <Check size={14} />
                ) : isCurrent ? (
                  <Clock size={14} />
                ) : (
                  index + 1
                )}
              </div>

              {index < STEPS.length - 1 && (
                <div
                  className={`w-0.5 h-6 my-0.5 ${
                    isDone ? "bg-green-500" : "bg-gray-200"
                  }`}
                />
              )}
            </div>

            <div className="pt-1">
              <p
                className={`text-sm font-medium ${
                  isCurrent
                    ? "text-orange-600 font-semibold"
                    : isDone
                    ? "text-gray-900"
                    : "text-gray-400"
                }`}
              >
                {step.label}
              </p>
              {isCurrent && (
                <p className="text-xs text-gray-500">Current status</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default OrderTimeline;
