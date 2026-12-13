import { Armchair } from "lucide-react";
import { Link } from "react-router-dom";

const tables = Array.from({ length: 20 }, (_, index) => ({
  id: index + 1,
  status:
    index < 12
      ? "Occupied"
      : index < 17
      ? "Available"
      : "Reserved",
}));

const tableColors = {
  Occupied: "bg-red-50 border-red-200 text-red-600",
  Available: "bg-green-50 border-green-200 text-green-600",
  Reserved: "bg-yellow-50 border-yellow-200 text-yellow-600",
};

function TableOverview() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-lg font-semibold">
          Live Tables
        </h2>

        <Link
          to="/admin/tables"
          className="text-orange-600 text-sm"
        >
          View All
        </Link>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-5 gap-3">
        {tables.map((table) => (
          <div
            key={table.id}
            className={`border rounded-lg p-3 text-center ${tableColors[table.status]}`}
          >
            <Armchair size={24} className="mx-auto" />

            <p className="text-sm font-semibold mt-2">
              T-{String(table.id).padStart(2, "0")}
            </p>

            <p className="text-xs mt-1">
              {table.status}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TableOverview;
