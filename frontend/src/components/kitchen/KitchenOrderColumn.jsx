import KitchenOrderCard from "./KitchenOrderCard";

const COLUMN_STYLES = {
  new: "bg-blue-500/15 border-blue-500/30 text-blue-300",
  preparing: "bg-orange-500/15 border-orange-500/30 text-orange-300",
  ready: "bg-emerald-500/15 border-emerald-500/30 text-emerald-300",
};

function KitchenOrderColumn({
  title,
  columnType,
  tickets,
  now,
  userRole,
  onStartCooking,
  onMarkReady,
  onPriorityChange,
  isUpdating,
}) {
  return (
    <section className="space-y-3">
      <div
        className={`rounded-xl border px-4 py-2.5 flex items-center justify-between ${COLUMN_STYLES[columnType]}`}
      >
        <h2 className="text-sm font-bold">{title}</h2>
        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-950/50">
          {tickets.length}
        </span>
      </div>

      {tickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center text-xs text-slate-500">
          No tickets in {title.toLowerCase()}
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map(({ order, items }) => (
            <KitchenOrderCard
              key={`${columnType}-${order.id}`}
              order={order}
              items={items}
              columnType={columnType}
              now={now}
              userRole={userRole}
              onStartCooking={onStartCooking}
              onMarkReady={onMarkReady}
              onPriorityChange={onPriorityChange}
              isUpdating={isUpdating}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default KitchenOrderColumn;
