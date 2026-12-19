import { useEffect } from "react";
import { NavLink, Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  UtensilsCrossed,
  ShoppingCart,
  ClipboardList,
  ConciergeBell,
  Receipt,
} from "lucide-react";
import CustomerNavbar from "./CustomerNavbar";
import { clearCart, selectCartCount } from "../../redux/slices/cartSlice";
import { clearSession } from "../../redux/slices/sessionSlice";
import { baseApi } from "../../redux/api/baseApi";
import { useSocket } from "../../socket/SocketProvider";

function CustomerLayout() {
  const cartCount = useSelector(selectCartCount);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const socketState = useSocket();
  const socket = socketState?.socket;

  useEffect(() => {
    if (!socket) return;

    const handleSessionClosed = () => {
      sessionStorage.removeItem("guestToken");
      sessionStorage.removeItem("sessionId");
      sessionStorage.removeItem("guestId");
      sessionStorage.removeItem("guestName");
      sessionStorage.removeItem("tableNumber");

      dispatch(clearCart());
      dispatch(clearSession());
      dispatch(baseApi.util.resetApiState());
      socket.disconnect();

      navigate("/session-ended", { replace: true });
    };

    socket.on("session:closed", handleSessionClosed);

    return () => {
      socket.off("session:closed", handleSessionClosed);
    };
  }, [socket, dispatch, navigate]);

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <CustomerNavbar />

      <main className="max-w-3xl mx-auto p-4">
        <Outlet />
      </main>

      {cartCount > 0 && location.pathname === "/menu" && (
        <div className="fixed bottom-16 left-0 right-0 z-30 px-4 pb-2 pointer-events-none">
          <div className="max-w-3xl mx-auto">
            <Link
              to="/cart"
              className="pointer-events-auto w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 px-4 rounded-xl shadow-lg flex items-center justify-center gap-2 text-sm transition-colors"
            >
              <ShoppingCart size={18} />
              <span>
                View Cart · {cartCount} {cartCount === 1 ? "item" : "items"}
              </span>
            </Link>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-gray-200">
        <div className="max-w-3xl mx-auto grid grid-cols-5 h-16">
          <NavLink
            to="/menu"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-xs font-medium ${
                isActive ? "text-orange-600" : "text-gray-500"
              }`
            }
          >
            <UtensilsCrossed size={19} />
            <span>Menu</span>
          </NavLink>

          <NavLink
            to="/cart"
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 text-xs font-medium ${
                isActive ? "text-orange-600" : "text-gray-500"
              }`
            }
          >
            <div className="relative">
              <ShoppingCart size={19} />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </div>
            <span>Cart</span>
          </NavLink>

          <NavLink
            to="/orders"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-xs font-medium ${
                isActive ? "text-orange-600" : "text-gray-500"
              }`
            }
          >
            <ClipboardList size={19} />
            <span>Orders</span>
          </NavLink>

          <NavLink
            to="/my-requests"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-xs font-medium ${
                isActive ? "text-orange-600" : "text-gray-500"
              }`
            }
          >
            <ConciergeBell size={19} />
            <span>Service</span>
          </NavLink>

          <NavLink
            to="/bill"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 text-xs font-medium ${
                isActive ? "text-orange-600" : "text-gray-500"
              }`
            }
          >
            <Receipt size={19} />
            <span>Bill</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}

export default CustomerLayout;
