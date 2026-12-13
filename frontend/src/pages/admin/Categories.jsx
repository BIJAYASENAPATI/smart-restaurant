import { Layers } from "lucide-react";

function Categories() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center gap-3">
        <Layers size={28} className="text-orange-600" />
        <h1 className="text-2xl font-bold">Categories</h1>
      </div>

      <p className="text-gray-500 mt-3">
        Organize menu items into food and beverage categories.
      </p>

      <div className="mt-8 p-10 border-2 border-dashed border-gray-200 rounded-xl text-center">
        <p className="text-gray-500">
          Category management features will be implemented in Phase 04.
        </p>
      </div>
    </div>
  );
}

export default Categories;
