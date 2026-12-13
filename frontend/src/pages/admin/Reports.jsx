import { ChartNoAxesCombined } from "lucide-react";

function Reports() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center gap-3">
        <ChartNoAxesCombined size={28} className="text-orange-600" />
        <h1 className="text-2xl font-bold">Reports</h1>
      </div>

      <p className="text-gray-500 mt-3">
        Analyze sales performance, top-selling items, and revenue trends.
      </p>

      <div className="mt-8 p-10 border-2 border-dashed border-gray-200 rounded-xl text-center">
        <p className="text-gray-500">
          Analytics and reporting features will be implemented in Phase 14.
        </p>
      </div>
    </div>
  );
}

export default Reports;
