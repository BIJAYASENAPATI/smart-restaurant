import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ConciergeBell,
  Clock,
  ChefHat,
  Armchair,
  ShoppingBag,
  CheckCircle2,
} from "lucide-react";
import { useGetMeQuery } from "../../redux/api/authApi";
import {
  useAcceptWaiterRequestMutation,
  useGetAllWaiterRequestsQuery,
} from "../../redux/api/waiterRequestApi";
import { useGetAllOrdersQuery } from "../../redux/api/orderApi";
import { useGetAllTablesQuery } from "../../redux/api/tableApi";
import { useSocket } from "../../socket/SocketProvider";

const getWaitingMinutes = (requestedAt) => {
  return Math.max(
    0,
    Math.floor((Date.now() - new Date(requestedAt).getTime()) / 60000)
  );
};

function WaiterDashboard() {
  const [nowTick, setNowTick] = useState(0);
  const [actionError, setActionError] = useState("");

  const { data: meData } = useGetMeQuery();
  const user = meData?.user;

  const socketState = useSocket();
  const connected = Boolean(socketState?.connected);

  useEffect(() => {
    const timer = setInterval(() => setNowTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const { data: requestData } = useGetAllWaiterRequestsQuery("all", {
    pollingInterval: connected ? 60000 : 5000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const { data: ordersData } = useGetAllOrdersQuery(undefined, {
    pollingInterval: connected ? 60000 : 5000,
    refetchOnFocus: true,
  });

  const { data: tablesData } = useGetAllTablesQuery(undefined, {
    pollingInterval: connected ? 60000 : 5000,
    refetchOnFocus: true,
  });

  const [acceptRequest, { isLoading: isAccepting }] =
    useAcceptWaiterRequestMutation();

  const requests = requestData?.data || [];
  const orders = ordersData?.orders || [];
  const tables = tablesData?.tables || [];

  const pendingRequests = requests.filter((r) => r.status === "pending");
  const myActiveRequests = requests.filter(
    (r) =>
      r.status === "accepted" &&
      String(r.assignedWaiter) === String(user?.id)
  );

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const resolvedToday = requests.filter(
    (r) =>
      r.status === "resolved" &&
      r.resolvedAt &&
      new Date(r.resolvedAt) >= startOfToday
  );

  const pendingOrders = orders.filter((o) => o.orderStatus === "pending");
  const readyOrders = orders.filter((o) => o.orderStatus === "ready");
  const occupiedTables = tables.filter((t) => t.status === "occupied");

  const stats = [
    {
      label: "Pending Requests",
      value: pendingRequests.length,
      icon: ConciergeBell,
      color: "text-orange-600 bg-orange-50",
    },
    {
      label: "My Active Requests",
      value: myActiveRequests.length,
      icon: Clock,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "Ready Orders",
      value: readyOrders.length,
      icon: ChefHat,
      color: "text-green-600 bg-green-50",
    },
    {
      label: "Occupied Tables",
      value: occupiedTables.length,
      icon: Armchair,
      color: "text-purple-600 bg-purple-50",
    },
    {
      label: "Pending Orders",
      value: pendingOrders.length,
      icon: ShoppingBag,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "Resolved Today",
      value: resolvedToday.length,
      icon: CheckCircle2,
      color: "text-emerald-600 bg-emerald-50",
    },
  ];

  const handleQuickAccept = async (id) => {
    setActionError("");
    try {
      await acceptRequest(id).unwrap();
    } catch (error) {
      setActionError(error?.data?.message || "Unable to accept request");
    }
  };

  return (
    <div className="space-y-6" data-tick={nowTick}>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs sm:text-sm font-medium text-gray-500">
                  {stat.label}
                </p>
                <div className={`p-2 rounded-xl ${stat.color}`}>
                  <Icon size={18} />
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-2">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">
            Incoming Service Requests
          </h2>
          <Link
            to="/waiter/requests"
            className="text-sm font-semibold text-orange-600 hover:text-orange-700"
          >
            View All
          </Link>
        </div>

        {actionError && (
          <p className="text-sm text-red-600 font-medium">{actionError}</p>
        )}

        {pendingRequests.length === 0 ? (
          <div className="py-8 text-center text-gray-500 space-y-2">
            <ConciergeBell size={28} className="mx-auto text-gray-300" />
            <p className="font-medium text-gray-700">
              Waiting for service requests
            </p>
            <p className="text-xs text-gray-500">
              New customer assistance requests will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingRequests.slice(0, 6).map((request) => {
              const mins = getWaitingMinutes(request.requestedAt);
              const priorityBadge =
                mins >= 5
                  ? "bg-red-100 text-red-700"
                  : mins >= 3
                    ? "bg-amber-100 text-amber-700"
                    : "bg-gray-100 text-gray-700";

              return (
                <div
                  key={request.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-gray-200 bg-slate-50"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-gray-900">
                        Table {String(request.table?.tableNumber ?? "--").padStart(2, "0")}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 capitalize">
                        {request.requestType.replaceAll("_", " ")}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${priorityBadge}`}
                      >
                        {mins === 0 ? "Just now" : `${mins} min ago`}
                      </span>
                    </div>

                    {request.message && (
                      <p className="text-sm text-gray-600">{request.message}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleQuickAccept(request.id)}
                    disabled={isAccepting}
                    className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold disabled:opacity-50"
                  >
                    Accept Request
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default WaiterDashboard;
