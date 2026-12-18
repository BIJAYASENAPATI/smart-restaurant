import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ShoppingBag, UtensilsCrossed } from "lucide-react";
import { selectCartCount } from "../../redux/slices/cartSlice";
import CallWaiterButton from "../CallWaiterButton";

function CustomerNavbar() {
  const { tableNumber, guestName } = useSelector((state) => state.session);
  const cartCount = useSelector(selectCartCount);

  const paddedTable = tableNumber
    ? String(tableNumber).padStart(2, "0")
    : "--";

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-200">
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
        <div>
          <Link to="/menu" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center">
              <UtensilsCrossed size={17} />
            </div>
            <span className="text-lg font-bold text-gray-900">
              DineSync
            </span>
          </Link>

          <p className="text-xs text-gray-500 mt-0.5">
            Table {paddedTable} · Welcome, {guestName || "Guest"}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <CallWaiterButton compact />

          <Link
            to="/cart"
            aria-label="View Cart"
            className="relative p-2.5 rounded-xl bg-orange-50 text-orange-600 hover:bg-orange-100 transition-colors"
          >
            <ShoppingBag size={20} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-orange-600 text-white text-[11px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}

export default CustomerNavbar;
