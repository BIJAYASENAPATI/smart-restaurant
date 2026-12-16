import {
  Clock,
  Pencil,
  Trash2,
  ImageOff,
} from "lucide-react";

function MenuItemCard({
  item,
  onEdit,
  onDelete,
  onToggle,
  isUpdating,
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
      {item.image ? (
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          className="w-full h-48 object-cover"
        />
      ) : (
        <div className="h-48 bg-gray-100 flex items-center justify-center">
          <ImageOff className="text-gray-400" />
        </div>
      )}

      <div className="p-4 space-y-3">
        <div className="flex justify-between text-xs">
          <span
            className={
              item.foodType === "veg"
                ? "text-green-600 font-medium"
                : "text-red-600 font-medium"
            }
          >
            ● {item.foodType === "veg" ? "Veg" : "Non-Veg"}
          </span>

          <span className="text-gray-500">
            {item.category?.name}
          </span>
        </div>

        <h2 className="font-semibold text-lg text-gray-900">
          {item.name}
        </h2>

        <p className="text-sm text-gray-500 line-clamp-2 min-h-[2.5rem]">
          {item.description || "No description provided."}
        </p>

        <h3 className="text-xl font-bold text-orange-600">
          ₹{Number(item.price).toLocaleString("en-IN")}
        </h3>

        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Clock size={16} />
          <span>{item.preparationTime} mins</span>
          <span>·</span>
          <span className="capitalize">{item.spiceLevel}</span>
        </div>

        <div className="flex justify-between items-center border-t border-gray-100 pt-3">
          <span
            className={`text-sm font-medium ${
              item.isAvailable ? "text-green-600" : "text-gray-500"
            }`}
          >
            {item.isAvailable ? "Available" : "Unavailable"}
          </span>

          <button
            type="button"
            role="switch"
            aria-checked={item.isAvailable}
            aria-label={`Availability of ${item.name}`}
            disabled={isUpdating}
            onClick={() => onToggle(item.id, !item.isAvailable)}
            className={`w-11 h-6 rounded-full p-1 transition-colors ${
              item.isAvailable ? "bg-green-600" : "bg-gray-400"
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                item.isAvailable ? "translate-x-5" : ""
              }`}
            />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onEdit(item)}
            className="flex-1 flex items-center justify-center gap-2 border border-gray-300 hover:bg-gray-50 rounded-lg p-2 text-sm font-medium"
          >
            <Pencil size={16} />
            Edit
          </button>

          <button
            type="button"
            onClick={() => onDelete(item)}
            className="flex-1 flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg p-2 text-sm font-medium"
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default MenuItemCard;
