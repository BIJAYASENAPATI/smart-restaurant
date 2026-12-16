import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Clock, Flame, ImageOff, Plus } from "lucide-react";
import { addToCart } from "../../redux/slices/cartSlice";

function FoodCard({ item, onCustomize }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const isCustomizable =
    (Array.isArray(item.customizations) && item.customizations.length > 0) ||
    (Array.isArray(item.addOns) &&
      item.addOns.some((addOn) => addOn.isAvailable !== false));

  const handleAddClick = (e) => {
    e.stopPropagation();

    if (isCustomizable) {
      onCustomize(item);
      return;
    }

    dispatch(
      addToCart({
        menuItemId: item.id,
        name: item.name,
        image: item.image,
        unitPrice: Number(item.price),
        customization: [],
        instructions: "",
      })
    );
  };

  return (
    <div
      onClick={() => navigate(`/menu/${item.id}`)}
      className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow cursor-pointer flex flex-col"
    >
      {item.image ? (
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          className="w-full h-44 object-cover"
        />
      ) : (
        <div className="h-44 bg-gray-100 flex items-center justify-center">
          <ImageOff className="text-gray-400" />
        </div>
      )}

      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span
              className={`font-semibold ${
                item.foodType === "veg" ? "text-green-600" : "text-red-600"
              }`}
            >
              ● {item.foodType === "veg" ? "Veg" : "Non-Veg"}
            </span>

            {isCustomizable && (
              <span className="text-[11px] font-medium text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                Customizable
              </span>
            )}
          </div>

          <h3 className="font-bold text-gray-900 text-base leading-snug">
            {item.name}
          </h3>

          <p className="text-xs text-gray-500 line-clamp-2">
            {item.description || "Freshly prepared for your table."}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1">
              <Clock size={13} />
              {item.preparationTime} mins
            </span>

            <span className="inline-flex items-center gap-1 capitalize">
              <Flame size={13} />
              {item.spiceLevel}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gray-100">
            <span className="text-lg font-bold text-gray-900">
              ₹{Number(item.price).toLocaleString("en-IN")}
            </span>

            <button
              type="button"
              disabled={!item.isAvailable}
              onClick={handleAddClick}
              className="inline-flex items-center gap-1 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl disabled:opacity-50 transition-colors"
            >
              <Plus size={14} />
              Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FoodCard;
