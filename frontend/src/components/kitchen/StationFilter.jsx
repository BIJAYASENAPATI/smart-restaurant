import { Filter } from "lucide-react";

const STATIONS = [
  { label: "All kitchen stations", value: "all" },
  { label: "Main Kitchen", value: "main" },
  { label: "Tandoor", value: "tandoor" },
  { label: "Beverage", value: "beverage" },
  { label: "Dessert", value: "dessert" },
];

export const STATION_LABELS = {
  all: "All Stations",
  main: "Main Kitchen",
  tandoor: "Tandoor",
  beverage: "Beverage",
  dessert: "Dessert",
};

function StationFilter({
  selectedStation,
  onChange,
  canSwitchStation,
  assignedStation,
}) {
  if (!canSwitchStation) {
    return (
      <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-orange-400 font-medium">
        <Filter size={15} />
        <span>{STATION_LABELS[assignedStation] || assignedStation}</span>
      </div>
    );
  }

  return (
    <div className="relative inline-flex items-center">
      <Filter
        size={15}
        className="absolute left-3.5 text-slate-400 pointer-events-none"
      />
      <select
        value={selectedStation}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Filter by kitchen station"
        className="bg-slate-900 border border-slate-800 text-white text-sm rounded-xl pl-9 pr-8 py-2 focus:outline-none focus:border-orange-500"
      >
        {STATIONS.map((station) => (
          <option key={station.value} value={station.value}>
            {station.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default StationFilter;
