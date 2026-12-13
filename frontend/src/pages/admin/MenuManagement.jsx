import { UtensilsCrossed } from "lucide-react";

function MenuManagement() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center gap-3">
        <UtensilsCrossed size={28} className="text-orange-600" />
        <h1 className="text-2xl font-bold">Menu Management</h1>
      </div>

      <p className="text-gray-500 mt-3">
        Manage restaurant food items, prices and availability.
      </p>

      <div className="mt-8 p-10 border-2 border-dashed border-gray-200 rounded-xl text-center">
        <p className="text-gray-500">
          Menu management features will be implemented in Phase 04.
        </p>
      </div>
    </div>
  );
}

export default MenuManagement;
