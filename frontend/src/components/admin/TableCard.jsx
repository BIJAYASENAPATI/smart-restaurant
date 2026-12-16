import {
  QrCode,
  Pencil,
  Trash2,
  Users,
  Clock,
  XCircle,
} from "lucide-react";

const STATUS_STYLES = {
  available: {
    card: "border-green-200",
    box: "bg-green-50 border-green-500 text-green-700",
    seat: "bg-green-300",
    dot: "text-green-600",
    label: "Available",
  },
  occupied: {
    card: "border-orange-200",
    box: "bg-orange-50 border-orange-500 text-orange-600",
    seat: "bg-orange-300",
    dot: "text-orange-600",
    label: "Occupied",
  },
  reserved: {
    card: "border-purple-200",
    box: "bg-purple-50 border-purple-500 text-purple-600",
    seat: "bg-purple-300",
    dot: "text-purple-600",
    label: "Reserved",
  },
  maintenance: {
    card: "border-gray-300",
    box: "bg-gray-100 border-gray-400 text-gray-600",
    seat: "bg-gray-300",
    dot: "text-gray-500",
    label: "Maintenance",
  },
};

function TableCard({
  table,
  onEdit,
  onViewQR,
  onDelete,
  onCloseSession,
  isClosing,
}) {
  const activeSession = table.sessions?.[0] || null;
  const guestCount = activeSession?.guests?.length || 0;
  const style = STATUS_STYLES[table.status] || STATUS_STYLES.available;
  const paddedNumber = String(table.tableNumber).padStart(2, "0");

  return (
    <div
      className={`bg-white border-2 ${style.card} rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-4`}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-gray-900">
          Table {paddedNumber}
        </h2>

        <span className={`text-xs font-semibold ${style.dot}`}>
          ● {style.label}
        </span>
      </div>

      {/* Visual Table */}
      <div className="flex flex-col items-center py-2">
        <div className="flex gap-3 mb-1.5">
          <span className={`w-6 h-2 rounded-full ${style.seat}`} />
          <span className={`w-6 h-2 rounded-full ${style.seat}`} />
        </div>

        <div
          className={`w-28 h-20 rounded-2xl border-2 ${style.box} flex items-center justify-center text-2xl font-bold`}
        >
          {paddedNumber}
        </div>

        <div className="flex gap-3 mt-1.5">
          <span className={`w-6 h-2 rounded-full ${style.seat}`} />
          <span className={`w-6 h-2 rounded-full ${style.seat}`} />
        </div>
      </div>

      {/* Capacity & Session Info */}
      <div className="text-center space-y-1.5">
        <div className="flex items-center justify-center gap-1.5 text-sm text-gray-600">
          <Users size={15} />
          <span>
            {table.capacity} seats
            {activeSession ? ` · ${guestCount} guests` : ""}
          </span>
        </div>

        {activeSession && (
          <div className="flex items-center justify-center gap-1.5 text-xs text-gray-500">
            <Clock size={13} />
            <span>
              Started{" "}
              {new Date(activeSession.startedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="pt-3 border-t border-gray-100 space-y-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onViewQR(table)}
            className="flex-1 flex items-center justify-center gap-1.5 border border-gray-300 hover:bg-gray-50 rounded-lg py-2 px-2 text-xs font-medium text-gray-700"
          >
            <QrCode size={14} />
            View QR
          </button>

          <button
            type="button"
            onClick={() => onEdit(table)}
            className="flex-1 flex items-center justify-center gap-1.5 border border-gray-300 hover:bg-gray-50 rounded-lg py-2 px-2 text-xs font-medium text-gray-700"
          >
            <Pencil size={14} />
            Edit
          </button>

          <button
            type="button"
            onClick={() => onDelete(table)}
            aria-label={`Delete Table ${paddedNumber}`}
            className="flex items-center justify-center gap-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg py-2 px-2.5 text-xs font-medium"
          >
            <Trash2 size={14} />
          </button>
        </div>

        {activeSession && (
          <button
            type="button"
            disabled={isClosing}
            onClick={() => onCloseSession(activeSession.id)}
            className="w-full flex items-center justify-center gap-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 rounded-lg py-2 text-xs font-semibold disabled:opacity-50"
          >
            <XCircle size={14} />
            {isClosing ? "Closing Session..." : "Close Dining Session"}
          </button>
        )}
      </div>
    </div>
  );
}

export default TableCard;
