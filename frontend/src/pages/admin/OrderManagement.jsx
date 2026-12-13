import { ShoppingBag } from "lucide-react";

function OrderManagement() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center gap-3">
        <ShoppingBag size={28} className="text-orange-600" />
        <h1 className="text-2xl font-bold">Order Management</h1>
      </div>

      <p className="text-gray-500 mt-3">
        Track incoming customer orders and manage order statuses.
      </p>

      <div className="mt-8 p-10 border-2 border-dashed border-gray-200 rounded-xl text-center">
        <p className="text-gray-500">
          Order management features will be implemented in Phase 07.
        </p>
      </div>
    </div>
  );
}

export default OrderManagement;
