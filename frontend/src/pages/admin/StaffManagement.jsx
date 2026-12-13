import { Users } from "lucide-react";

function StaffManagement() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center gap-3">
        <Users size={28} className="text-orange-600" />
        <h1 className="text-2xl font-bold">Staff Management</h1>
      </div>

      <p className="text-gray-500 mt-3">
        Manage waiters, kitchen staff, roles, and account status.
      </p>

      <div className="mt-8 p-10 border-2 border-dashed border-gray-200 rounded-xl text-center">
        <p className="text-gray-500">
          Staff management UI will be implemented using the existing Phase 02 APIs.
        </p>
      </div>
    </div>
  );
}

export default StaffManagement;
