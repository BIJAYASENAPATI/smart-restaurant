import { AlertTriangle, CheckCircle2, Flame, Play } from "lucide-react";
import OrderTimer from "./OrderTimer";
import { STATION_LABELS } from "./StationFilter";

const PRIORITY_STYLES = {
  urgent: "bg-red-500/15 border-red-500/40 text-red-400",
  high: "bg-amber-500/15 border-amber-500/40 text-amber-400",
  normal: "",
};

function KitchenOrderCard({
  order,
  items,
  columnType,
  now,
  userRole,
  onStartCooking,
  onMarkReady,
  onPriorityChange,
  isUpdating,
}) {
  const tableNum = order.table?.tableNumber
    ? String(order.table.tableNumber).padStart(2, "0")
    : "--";

  const hasUrgent = items.some((it) => it.priority === "urgent");
  const hasHigh = !hasUrgent && items.some((it) => it.priority === "high");
  const cardPriority = hasUrgent ? "urgent" : hasHigh ? "high" : "normal";

  const isDelayed = items.some((it) => {
    if (columnType === "ready") return false;
    const refTime =
      columnType === "preparing"
        ? it.preparationStartedAt || it.sentToKitchenAt || order.createdAt
        : it.sentToKitchenAt || order.createdAt;
    const elapsedSec = (now - new Date(refTime).getTime()) / 1000;
    return elapsedSec > Number(it.preparationTime || 15) * 60;
  });

  const primaryItem = items[0];
  const timerStart =
    columnType === "preparing"
      ? primaryItem?.preparationStartedAt ||
        primaryItem?.sentToKitchenAt ||
        order.createdAt
      : columnType === "ready"
      ? primaryItem?.readyAt || order.createdAt
      : primaryItem?.sentToKitchenAt || order.createdAt;

  return (
    <div
      className={`bg-slate-900 rounded-2xl p-4 border space-y-3 transition-colors ${
        isDelayed
          ? "border-red-500/70 shadow-lg shadow-red-950/30"
          : hasUrgent
          ? "border-red-500/50"
          : "border-slate-800"
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-white text-base">
              {order.orderNumber?.slice(0, 10) || `#${order.id}`}
            </h3>

            {cardPriority !== "normal" && (
              <span
                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${PRIORITY_STYLES[cardPriority]}`}
              >
                {cardPriority}
              </span>
            )}
          </div>

          <p className="text-xs text-slate-400 mt-0.5">Table {tableNum}</p>
        </div>

        <div className="text-right">
          <OrderTimer
            startedAt={timerStart}
            expectedMinutes={primaryItem?.preparationTime || 15}
            endedAt={columnType === "ready" ? primaryItem?.readyAt : null}
            now={now}
          />
          {isDelayed && (
            <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-400 mt-0.5">
              <AlertTriangle size={12} />
              Delayed
            </p>
          )}
        </div>
      </div>

      {/* Items */}
      <div className="space-y-2.5">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-3 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-white">
                  {item.quantity} × {item.name}
                </p>

                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {STATION_LABELS[item.kitchenStation] ||
                      item.kitchenStation}
                  </span>

                  {item.priority !== "normal" && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded border uppercase font-semibold ${
                        PRIORITY_STYLES[item.priority]
                      }`}
                    >
                      {item.priority}
                    </span>
                  )}
                </div>

                {item.customization?.length > 0 && (
                  <p className="text-xs text-slate-400 mt-1">
                    {item.customization.map((opt) => opt.name).join(", ")}
                  </p>
                )}

                {item.instructions && (
                  <p className="text-xs text-orange-400 italic mt-1">
                    “{item.instructions}”
                  </p>
                )}
              </div>

              {userRole === "admin" && columnType !== "ready" && (
                <select
                  value={item.priority || "normal"}
                  disabled={isUpdating}
                  onChange={(e) => onPriorityChange(item.id, e.target.value)}
                  aria-label={`Priority for ${item.name}`}
                  className="bg-slate-900 border border-slate-700 text-slate-200 text-[11px] rounded-lg px-2 py-1 focus:outline-none focus:border-orange-500"
                >
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              )}
            </div>

            {userRole === "kitchen" && columnType === "new" && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onStartCooking(item.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 py-2 text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <Play size={13} />
                Start cooking
              </button>
            )}

            {userRole === "kitchen" && columnType === "preparing" && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onMarkReady(item.id)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600/20 hover:bg-orange-600/30 border border-orange-500/30 text-orange-300 py-2 text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <Flame size={13} />
                Mark ready
              </button>
            )}

            {columnType === "ready" && (
              <div className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 py-2 text-xs font-semibold">
                <CheckCircle2 size={13} />
                Awaiting waiter
              </div>
            )}
          </div>
        ))}
      </div>

      {order.instructions && (
        <p className="text-xs text-slate-400 bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2">
          <span className="text-slate-300 font-semibold">Order note:</span>{" "}
          {order.instructions}
        </p>
      )}

      {Array.isArray(order.items) && order.items.length > 0 && (
        <div className="pt-2 border-t border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Preparation progress</span>
            <span className="font-semibold text-slate-200">
              {order.items.filter((i) => i.status === "ready").length}/
              {order.items.length} ready
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all"
              style={{
                width: `${Math.round(
                  (order.items.filter((i) => i.status === "ready").length /
                    order.items.length) *
                    100
                )}%`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default KitchenOrderCard;
