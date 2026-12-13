import { Settings } from "lucide-react";

function RestaurantSettings() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center gap-3">
        <Settings size={28} className="text-orange-600" />
        <h1 className="text-2xl font-bold">Restaurant Settings</h1>
      </div>

      <p className="text-gray-500 mt-3">
        Configure restaurant profile, tax rates, and operating preferences.
      </p>

      <div className="mt-8 p-10 border-2 border-dashed border-gray-200 rounded-xl text-center">
        <p className="text-gray-500">
          Restaurant settings will be implemented in later development.
        </p>
      </div>
    </div>
  );
}

export default RestaurantSettings;
