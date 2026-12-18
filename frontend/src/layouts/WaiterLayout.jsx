import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  LayoutDashboard,
  ConciergeBell,
  ShoppingBag,
  Armchair,
  Menu,
  X,
  Volume2,
  VolumeX,
  LogOut,
} from "lucide-react";
import { useGetMeQuery, useLogoutMutation } from "../redux/api/authApi";
import { useGetAllWaiterRequestsQuery } from "../redux/api/waiterRequestApi";
import { baseApi } from "../redux/api/baseApi";
import { useSocket } from "../socket/SocketProvider";
import SocketStatus from "../components/SocketStatus";

const navItems = [
  { name: "Dashboard", path: "/waiter/dashboard", icon: LayoutDashboard },
  { name: "Requests", path: "/waiter/requests", icon: ConciergeBell },
  { name: "Orders", path: "/waiter/orders", icon: ShoppingBag },
  { name: "Tables", path: "/waiter/tables", icon: Armchair },
];

const playWaiterChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(784, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1046.5, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Audio blocked by browser policy
  }
};

function WaiterLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const audioRef = useRef(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { data: meData } = useGetMeQuery();
  const user = meData?.user;
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();

  const socketState = useSocket();
  const socket = socketState?.socket;
  const connected = Boolean(socketState?.connected);

  const { data: pendingData } = useGetAllWaiterRequestsQuery("pending", {
    pollingInterval: connected ? 60000 : 5000,
  });
  const pendingCount = pendingData?.data?.length || 0;

  const enableSound = async () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      return;
    }

    try {
      if (!audioRef.current) {
        audioRef.current = new Audio("/sounds/waiter-alert.mp3");
      }
      await audioRef.current.play();
    } catch {
      playWaiterChime();
    }
    setSoundEnabled(true);
  };

  useEffect(() => {
    if (!socket) return;

    const handleWaiterAlert = () => {
      if (!soundEnabled) return;

      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {
          playWaiterChime();
        });
      } else {
        playWaiterChime();
      }
    };

    socket.on("waiter:called", handleWaiterAlert);
    socket.on("order:ready", handleWaiterAlert);

    return () => {
      socket.off("waiter:called", handleWaiterAlert);
      socket.off("order:ready", handleWaiterAlert);
    };
  }, [socket, soundEnabled]);

  const handleLogout = async () => {
    try {
      await logout().unwrap();
      dispatch(baseApi.util.resetApiState());
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20 lg:pb-0">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 text-white transform transition-transform duration-200 lg:translate-x-0 flex flex-col ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-gray-800">
          <div>
            <h1 className="text-lg font-bold text-orange-500">DineSync</h1>
            <p className="text-xs text-gray-400">Waiter Panel</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-gray-400 hover:text-white"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-orange-600 text-white"
                      : "text-gray-300 hover:bg-gray-800 hover:text-white"
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} />
                  {item.name}
                </span>
                {item.path === "/waiter/requests" && pendingCount > 0 && (
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-orange-500/20 text-orange-300">
                    {pendingCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-800 space-y-3">
          <div className="text-xs text-gray-400">
            Signed in as{" "}
            <span className="text-white font-semibold">
              {user?.name || "Waiter"}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-gray-800 hover:bg-red-600/20 text-gray-200 hover:text-red-400 text-sm font-medium transition-colors"
          >
            <LogOut size={16} />
            {isLoggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      </aside>

      <div className="lg:ml-64 min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-gray-200">
          <div className="h-16 px-4 md:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-1.5 rounded-lg text-gray-700 hover:bg-gray-100"
                aria-label="Open sidebar"
              >
                <Menu size={22} />
              </button>
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  DineSync Waiter
                </h2>
                <p className="text-xs text-gray-500">
                  Welcome back, {user?.name || "Staff"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <SocketStatus className="text-gray-700" />

              <button
                type="button"
                onClick={enableSound}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  soundEnabled
                    ? "bg-green-50 border-green-200 text-green-700"
                    : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                }`}
              >
                {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
                <span className="hidden sm:inline">
                  {soundEnabled ? "Sound Enabled" : "Enable Notification Sound"}
                </span>
              </button>
            </div>
          </div>
        </header>

        <main className="p-4 md:p-6 max-w-7xl mx-auto">
          <Outlet />
        </main>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-gray-200 lg:hidden">
        <div className="grid grid-cols-4 h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-1 text-xs font-medium ${
                    isActive ? "text-orange-600" : "text-gray-500"
                  }`
                }
              >
                <div className="relative">
                  <Icon size={19} />
                  {item.path === "/waiter/requests" && pendingCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {pendingCount}
                    </span>
                  )}
                </div>
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default WaiterLayout;
