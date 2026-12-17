import { AlarmClock, CheckCircle2, ClipboardList, Flame } from "lucide-react";

function KitchenStats({ stats, isLoading }) {
  const cards = [
    {
      label: "New Orders",
      value: stats?.newOrders ?? 0,
      color: "text-blue-400",
      icon: ClipboardList,
    },
    {
      label: "Preparing",
      value: stats?.preparingOrders ?? 0,
      color: "text-orange-400",
      icon: Flame,
    },
    {
      label: "Ready",
      value: stats?.readyOrders ?? 0,
      color: "text-emerald-400",
      icon: CheckCircle2,
    },
    {
      label: "Delayed",
      value: stats?.delayedOrders ?? 0,
      color: "text-red-400",
      icon: AlarmClock,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between"
          >
            <div>
              <p className="text-xs text-slate-400 font-medium">{card.label}</p>
              <p className={`text-2xl font-bold mt-1 ${card.color}`}>
                {isLoading ? "--" : String(card.value).padStart(2, "0")}
              </p>
            </div>

            <Icon size={22} className={card.color} />
          </div>
        );
      })}
    </div>
  );
}

export default KitchenStats;
