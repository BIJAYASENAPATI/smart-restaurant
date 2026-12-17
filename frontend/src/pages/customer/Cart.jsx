import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ShoppingBag, Trash2 } from "lucide-react";
import {
  clearCart,
  selectCartCount,
  selectCartItems,
  selectCartSubtotal,
  setOrderInstructions,
} from "../../redux/slices/cartSlice";
import { useCreateOrderMutation } from "../../redux/api/orderApi";
import CartItem from "../../components/customer/CartItem";

const PENDING_KEY_STORAGE = "pendingOrderIdempotencyKey";

function Cart() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const items = useSelector(selectCartItems);
  const cartCount = useSelector(selectCartCount);
  const subtotal = useSelector(selectCartSubtotal);
  const orderInstructions = useSelector(
    (state) => state.cart.orderInstructions
  );
  const tableNumber = useSelector((state) => state.session.tableNumber);

  const [createOrder, { isLoading }] = useCreateOrderMutation();
  const [error, setError] = useState("");
  const orderKeyRef = useRef(
    sessionStorage.getItem(PENDING_KEY_STORAGE) || null
  );

  const taxRate = 0.05;
  const tax = Math.round(subtotal * taxRate * 100) / 100;
  const total = subtotal + tax;

  const handlePlaceOrder = async () => {
    if (!items.length || isLoading) return;
    setError("");

    if (!orderKeyRef.current) {
      orderKeyRef.current = crypto.randomUUID();
      sessionStorage.setItem(PENDING_KEY_STORAGE, orderKeyRef.current);
    }

    try {
      const payload = {
        idempotencyKey: orderKeyRef.current,
        items: items.map((item) => ({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          customization: (item.customization || []).map((option) =>
            String(option.optionId)
          ),
          instructions: item.instructions || "",
        })),
        instructions: orderInstructions || "",
      };

      const result = await createOrder(payload).unwrap();

      dispatch(clearCart());
      orderKeyRef.current = null;
      sessionStorage.removeItem(PENDING_KEY_STORAGE);

      navigate(`/orders/${result.order.id}`, {
        replace: true,
      });
    } catch (err) {
      setError(
        err?.data?.message || "Unable to place order. Please retry."
      );
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center space-y-4">
        <ShoppingBag className="mx-auto text-gray-400" size={36} />
        <div>
          <h1 className="text-lg font-bold text-gray-900">
            Your Cart is Empty
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Add delicious dishes from the menu to get started.
          </p>
        </div>

        <Link
          to="/menu"
          className="inline-block bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Your Cart</h1>
          <p className="text-xs text-gray-500">
            Table {tableNumber ? String(tableNumber).padStart(2, "0") : "--"} ·{" "}
            {cartCount} {cartCount === 1 ? "item" : "items"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => dispatch(clearCart())}
          className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
        >
          <Trash2 size={14} />
          Clear Cart
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {items.map((item) => (
          <CartItem key={item.cartItemId} item={item} />
        ))}
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm space-y-2">
        <label className="block text-xs font-semibold text-gray-700">
          Special cooking instructions
        </label>
        <textarea
          rows={2}
          value={orderInstructions}
          onChange={(e) => dispatch(setOrderInstructions(e.target.value))}
          placeholder="Special cooking instructions..."
          maxLength={500}
          className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
        />
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-3">
        <div className="flex justify-between text-sm text-gray-600">
          <span>Subtotal</span>
          <span>₹{subtotal.toFixed(2)}</span>
        </div>

        <div className="flex justify-between text-sm text-gray-600">
          <span>Estimated Tax (5%)</span>
          <span>₹{tax.toFixed(2)}</span>
        </div>

        <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-100">
          <span>Total</span>
          <span className="text-orange-600">₹{total.toFixed(2)}</span>
        </div>

        <button
          type="button"
          onClick={handlePlaceOrder}
          disabled={isLoading}
          className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 rounded-xl text-sm disabled:opacity-60 transition-colors"
        >
          {isLoading ? "Placing Order..." : "Place Order"}
        </button>
      </div>
    </div>
  );
}

export default Cart;
