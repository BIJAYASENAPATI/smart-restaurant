import { Armchair } from "lucide-react";

function LiveTables() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center gap-3">
        <Armchair size={28} className="text-orange-600" />
        <h1 className="text-2xl font-bold">Live Tables</h1>
      </div>

      <p className="text-gray-500 mt-3">
        Monitor table occupancy, dining sessions, and QR codes.
      </p>

      <div className="mt-8 p-10 border-2 border-dashed border-gray-200 rounded-xl text-center">
        <p className="text-gray-500">
          Live table management features will be implemented in Phase 05.
        </p>
      </div>
    </div>
  );
}

export default LiveTables;
