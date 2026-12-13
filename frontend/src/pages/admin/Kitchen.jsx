import { ChefHat } from "lucide-react";

function Kitchen() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center gap-3">
        <ChefHat size={28} className="text-orange-600" />
        <h1 className="text-2xl font-bold">Kitchen</h1>
      </div>

      <p className="text-gray-500 mt-3">
        Monitor live kitchen preparation queues and order progress.
      </p>

      <div className="mt-8 p-10 border-2 border-dashed border-gray-200 rounded-xl text-center">
        <p className="text-gray-500">
          Kitchen display features will be implemented in Phase 08.
        </p>
      </div>
    </div>
  );
}

export default Kitchen;
