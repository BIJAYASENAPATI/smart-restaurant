import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { ConciergeBell, LogOut, CheckCircle2 } from "lucide-react";
import { baseApi } from "../redux/api/baseApi";
import { useLogoutMutation } from "../redux/api/authApi";

function WaiterDashboard() {
  const [logout, { isLoading }] = useLogoutMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();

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
    <div className="min-h-screen bg-slate-950 text-white p-6 flex items-center justify-center">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between pb-5 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ConciergeBell size={22} />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">
                Waiter Dashboard
              </h1>
              <p className="text-sm text-slate-400">/waiter/dashboard</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoading}
            title="Logout"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut size={18} />
            <span className="text-sm">Logout</span>
          </button>
        </div>

        <div className="pt-5 space-y-2">
          <p className="text-lg font-semibold text-white">
            Welcome, Waiter
          </p>
          <p className="text-sm text-slate-300">Role: waiter</p>
          <div className="flex items-center gap-2 text-sm text-green-400 pt-1">
            <CheckCircle2 size={16} />
            <span>Authentication successful</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WaiterDashboard;
