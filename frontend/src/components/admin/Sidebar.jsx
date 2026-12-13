import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  Armchair,
  UtensilsCrossed,
  Layers,
  ShoppingBag,
  ChefHat,
  Users,
  Wallet,
  ChartNoAxesCombined,
  Settings,
  X,
} from "lucide-react";

const menuItems = [
  {
    name: "Dashboard",
    path: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Live Tables",
    path: "/admin/tables",
    icon: Armchair,
  },
  {
    name: "Menu Management",
    path: "/admin/menu",
    icon: UtensilsCrossed,
  },
  {
    name: "Categories",
    path: "/admin/categories",
    icon: Layers,
  },
  {
    name: "Order Management",
    path: "/admin/orders",
    icon: ShoppingBag,
  },
  {
    name: "Kitchen",
    path: "/admin/kitchen",
    icon: ChefHat,
  },
  {
    name: "Staff Management",
    path: "/admin/staff",
    icon: Users,
  },
  {
    name: "Billing & Payments",
    path: "/admin/billing",
    icon: Wallet,
  },
  {
    name: "Reports",
    path: "/admin/reports",
    icon: ChartNoAxesCombined,
  },
  {
    name: "Restaurant Settings",
    path: "/admin/settings",
    icon: Settings,
  },
];

function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 h-dvh
          w-64 bg-gray-900 text-white
          flex flex-col transition-transform duration-300
          lg:translate-x-0
          ${isOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between p-5 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <UtensilsCrossed className="text-orange-500" />

            <div>
              <h1 className="font-bold">
                Smart Restaurant
              </h1>

              <p className="text-xs text-gray-400">
                Admin Panel
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3
                  rounded-lg text-sm transition-colors
                  ${
                    isActive
                      ? "bg-orange-600 text-white"
                      : "text-gray-300 hover:bg-gray-800"
                  }`
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-700">
          <p className="text-xs text-gray-400">
            Smart Restaurant System
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Version 1.0
          </p>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
