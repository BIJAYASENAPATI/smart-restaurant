import { useState } from "react";
import {
  Menu,
  Bell,
  ChevronDown,
  LogOut,
  User,
} from "lucide-react";

import { useNavigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";

import {
  useGetMeQuery,
  useLogoutMutation,
} from "../../redux/api/authApi";

import { baseApi } from "../../redux/api/baseApi";
import SocketStatus from "../SocketStatus";

function Navbar({ onMenuClick }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [error, setError] = useState("");

  const { data } = useGetMeQuery();
  const [logout, { isLoading }] = useLogoutMutation();

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const user = data?.user;

  const pageTitles = {
    dashboard: "Dashboard",
    tables: "Live Tables",
    menu: "Menu Management",
    categories: "Categories",
    orders: "Order Management",
    kitchen: "Kitchen",
    staff: "Staff Management",
    billing: "Billing & Payments",
    reports: "Reports",
    settings: "Restaurant Settings",
  };

  const page = location.pathname.split("/")[2];

  const handleLogout = async () => {
    try {
      await logout().unwrap();

      dispatch(baseApi.util.resetApiState());

      navigate("/login", { replace: true });
    } catch {
      setError("Logout failed. Please try again.");
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-200">
      <div className="h-16 px-4 md:px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="lg:hidden"
            aria-label="Open sidebar"
          >
            <Menu size={24} />
          </button>

          <h2 className="text-lg font-semibold">
            {pageTitles[page] || "Admin Panel"}
          </h2>
        </div>

        <div className="flex items-center gap-4">
          <SocketStatus className="text-gray-700" />

          <Bell
            size={22}
            className="text-gray-600"
            aria-label="Notifications placeholder"
          />

          <div className="relative">
            <button
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-2"
              aria-expanded={profileOpen}
            >
              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold">
                {user?.name?.charAt(0).toUpperCase() || "A"}
              </div>

              <div className="hidden sm:block text-left">
                <p className="text-sm font-semibold">
                  {user?.name || "Admin"}
                </p>

                <p className="text-xs text-gray-500">
                  Administrator
                </p>
              </div>

              <ChevronDown size={16} />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-3 w-56 rounded-lg bg-white border border-gray-200 shadow-lg p-2">
                <div className="flex items-center gap-2 p-3 text-sm">
                  <User size={17} />
                  {user?.name || "Admin"}
                </div>

                <hr className="border-gray-200" />

                <button
                  onClick={handleLogout}
                  disabled={isLoading}
                  className="flex items-center gap-2 p-3 w-full text-red-600 hover:bg-red-50 rounded-lg text-sm"
                >
                  <LogOut size={17} />
                  {isLoading ? "Logging out..." : "Logout"}
                </button>

                {error && (
                  <p className="p-2 text-xs text-red-600">
                    {error}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
