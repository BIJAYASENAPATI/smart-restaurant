import { useDispatch } from "react-redux";
import { ImageOff, Minus, Plus, Trash2 } from "lucide-react";
import {
  decreaseQuantity,
  increaseQuantity,
  removeFromCart,
} from "../../redux/slices/cartSlice";

function CartItem({ item }) {
  const dispatch = useDispatch();

  const addonTotal = (item.customization || []).reduce(
    (sum, opt) => sum + Number(opt.price || 0),
    0
  );
  const lineTotal = (Number(item.unitPrice) + addonTotal) * item.quantity;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm flex gap-3.5">
      {item.image ? (
        <img
          src={item.image}
          alt={item.name}
          className="w-20 h-20 rounded-xl object-cover shrink-0"
        />
      ) : (
        <div className="w-20 h-20 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
          <ImageOff size={18} className="text-gray-400" />
        </div>
      )}

      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-gray-900 text-sm truncate">
            {item.name}
          </h3>

          <button
            type="button"
            onClick={() => dispatch(removeFromCart(item.cartItemId))}
            aria-label={`Remove ${item.name}`}
            className="text-gray-400 hover:text-red-600 shrink-0"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {item.customization?.length > 0 && (
          <p className="text-xs text-gray-500">
            {item.customization.map((opt) => opt.name).join(", ")}
          </p>
        )}

        {item.instructions && (
          <p className="text-xs text-orange-600 italic">
            “{item.instructions}”
          </p>
        )}

        <div className="flex items-center justify-between pt-2">
          <div className="inline-flex items-center border border-gray-200 rounded-lg bg-gray-50">
            <button
              type="button"
              onClick={() => dispatch(decreaseQuantity(item.cartItemId))}
              aria-label="Decrease quantity"
              className="p-1.5 text-gray-600 hover:text-gray-900"
            >
              <Minus size={14} />
            </button>
            <span className="px-2.5 text-xs font-semibold">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => dispatch(increaseQuantity(item.cartItemId))}
              aria-label="Increase quantity"
              className="p-1.5 text-gray-600 hover:text-gray-900"
            >
              <Plus size={14} />
            </button>
          </div>

          <span className="text-sm font-bold text-gray-900">
            ₹{lineTotal.toLocaleString("en-IN")}
          </span>
        </div>
      </div>
    </div>
  );
}

export default CartItem;
