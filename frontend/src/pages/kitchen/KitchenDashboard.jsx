import { useEffect, useMemo, useRef, useState } from "react";
import { ChefHat } from "lucide-react";
import { useGetMeQuery } from "../../redux/api/authApi";
import {
  useGetKitchenOrdersQuery,
  useGetKitchenStatsQuery,
  useMarkItemReadyMutation,
  useStartCookingMutation,
  useUpdateItemPriorityMutation,
} from "../../redux/api/kitchenApi";
import KitchenNavbar from "../../components/kitchen/KitchenNavbar";
import KitchenStats from "../../components/kitchen/KitchenStats";
import StationFilter from "../../components/kitchen/StationFilter";
import KitchenOrderColumn from "../../components/kitchen/KitchenOrderColumn";
import { useSocket } from "../../socket/SocketProvider";

const PRIORITY_RANK = { urgent: 0, high: 1, normal: 2 };

const playNotificationChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  } catch {
    // Audio playback blocked by browser autoplay policy
  }
};

const sortTickets = (tickets) => {
  return [...tickets].sort((a, b) => {
    const rankA = Math.min(
      ...a.items.map((it) => PRIORITY_RANK[it.priority] ?? 2)
    );
    const rankB = Math.min(
      ...b.items.map((it) => PRIORITY_RANK[it.priority] ?? 2)
    );
    if (rankA !== rankB) return rankA - rankB;
    return (
      new Date(a.order.createdAt).getTime() -
      new Date(b.order.createdAt).getTime()
    );
  });
};

function KitchenDashboard() {
  const { data: meData } = useGetMeQuery();
  const user = meData?.user;
  const userRole = user?.role || "kitchen";
  const assignedStation =
    userRole === "admin" ? "all" : user?.kitchenStation || "main";
  const canSwitchStation =
    userRole === "admin" || assignedStation === "all";

  const [selectedStation, setSelectedStation] = useState("all");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [actionError, setActionError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const previousItemIdsRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const queryParams =
    canSwitchStation && selectedStation !== "all"
      ? { station: selectedStation }
      : undefined;

  const socketState = useSocket();
  const socket = socketState?.socket;
  const socketConnected = Boolean(socketState?.connected);

  useEffect(() => {
    if (!socket) return;

    const handleNewKitchenOrder = (data) => {
      console.log("New kitchen order:", data.orderNumber);
    };

    socket.on("order:kitchen", handleNewKitchenOrder);

    return () => {
      socket.off("order:kitchen", handleNewKitchenOrder);
    };
  }, [socket]);

  const {
    data: ordersData,
    isLoading: isOrdersLoading,
    isError: isOrdersError,
    isFetching,
    refetch,
  } = useGetKitchenOrdersQuery(queryParams, {
    pollingInterval: socketConnected ? 60000 : 5000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const {
    data: statsData,
    isLoading: isStatsLoading,
    isError: isStatsError,
  } = useGetKitchenStatsQuery(queryParams, {
    pollingInterval: socketConnected ? 60000 : 5000,
    refetchOnFocus: true,
  });

  const [startCooking, { isLoading: isStarting }] = useStartCookingMutation();
  const [markItemReady, { isLoading: isMarkingReady }] =
    useMarkItemReadyMutation();
  const [updatePriority, { isLoading: isUpdatingPriority }] =
    useUpdateItemPriorityMutation();

  const isUpdating = isStarting || isMarkingReady || isUpdatingPriority;
  const isConnected = socketConnected && !isOrdersError && !isStatsError;

  const orders = ordersData?.orders || [];
  const stats = statsData?.stats;

  useEffect(() => {
    previousItemIdsRef.current = null;
  }, [selectedStation]);

  useEffect(() => {
    if (!ordersData || isOrdersError) return;

    const currentIds = new Set(
      orders.flatMap((order) => (order.items || []).map((item) => item.id))
    );

    if (previousItemIdsRef.current === null) {
      previousItemIdsRef.current = currentIds;
      return;
    }

    const hasNewItem = orders.some((order) =>
      (order.items || []).some(
        (item) =>
          item.status === "sent_to_kitchen" &&
          !previousItemIdsRef.current.has(item.id)
      )
    );

    if (hasNewItem && soundEnabled) {
      playNotificationChime();
    }

    previousItemIdsRef.current = currentIds;
  }, [ordersData, orders, soundEnabled, isOrdersError]);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playNotificationChime();
      }
      return next;
    });
  };

  const { newTickets, preparingTickets, readyTickets } = useMemo(() => {
    const nextNew = [];
    const nextPreparing = [];
    const nextReady = [];

    for (const order of orders) {
      const newItems = [];
      const prepItems = [];
      const readyItems = [];

      for (const item of order.items || []) {
        if (item.status === "sent_to_kitchen") newItems.push(item);
        else if (item.status === "preparing") prepItems.push(item);
        else if (item.status === "ready") readyItems.push(item);
      }

      if (newItems.length > 0) nextNew.push({ order, items: newItems });
      if (prepItems.length > 0) nextPreparing.push({ order, items: prepItems });
      if (readyItems.length > 0) nextReady.push({ order, items: readyItems });
    }

    return {
      newTickets: sortTickets(nextNew),
      preparingTickets: sortTickets(nextPreparing),
      readyTickets: sortTickets(nextReady),
    };
  }, [orders]);

  const handleStartCooking = async (itemId) => {
    setActionError("");
    try {
      await startCooking(itemId).unwrap();
    } catch (err) {
      setActionError(err?.data?.message || "Failed to start cooking");
    }
  };

  const handleMarkReady = async (itemId) => {
    setActionError("");
    try {
      await markItemReady(itemId).unwrap();
    } catch (err) {
      setActionError(err?.data?.message || "Failed to mark item ready");
    }
  };

  const handlePriorityChange = async (itemId, priority) => {
    setActionError("");
    try {
      await updatePriority({ itemId, priority }).unwrap();
    } catch (err) {
      setActionError(err?.data?.message || "Failed to update priority");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      <KitchenNavbar
        user={user}
        assignedStation={assignedStation}
        isConnected={isConnected}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <StationFilter
            selectedStation={selectedStation}
            onChange={setSelectedStation}
            canSwitchStation={canSwitchStation}
            assignedStation={assignedStation}
          />

          <span className="text-xs text-slate-400">
            {isFetching && !isOrdersLoading
              ? "Refreshing orders..."
              : "Auto-refreshing every 5s"}
          </span>
        </div>

        <KitchenStats stats={stats} isLoading={isStatsLoading} />

        {isOrdersError && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400 flex items-center justify-between">
            <span>Unable to refresh kitchen orders.</span>
            <button
              type="button"
              onClick={refetch}
              className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        )}

        {actionError && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-400">
            {actionError}
          </div>
        )}

        {isOrdersLoading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center text-slate-400">
            Loading kitchen tickets...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-12 text-center space-y-2">
            <ChefHat className="mx-auto text-slate-500" size={36} />
            <p className="text-base font-semibold text-white">
              All caught up!
            </p>
            <p className="text-sm text-slate-400">
              No active kitchen tickets right now.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            <KitchenOrderColumn
              title="New Orders"
              columnType="new"
              tickets={newTickets}
              now={now}
              userRole={userRole}
              onStartCooking={handleStartCooking}
              onMarkReady={handleMarkReady}
              onPriorityChange={handlePriorityChange}
              isUpdating={isUpdating}
            />

            <KitchenOrderColumn
              title="Preparing"
              columnType="preparing"
              tickets={preparingTickets}
              now={now}
              userRole={userRole}
              onStartCooking={handleStartCooking}
              onMarkReady={handleMarkReady}
              onPriorityChange={handlePriorityChange}
              isUpdating={isUpdating}
            />

            <KitchenOrderColumn
              title="Ready"
              columnType="ready"
              tickets={readyTickets}
              now={now}
              userRole={userRole}
              onStartCooking={handleStartCooking}
              onMarkReady={handleMarkReady}
              onPriorityChange={handlePriorityChange}
              isUpdating={isUpdating}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800 bg-slate-950 px-4 py-3 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span>
            {user?.name || "Kitchen staff"} · Shift active
          </span>
          <span>
            {soundEnabled ? "Sound enabled" : "Sound muted"}
          </span>
        </div>
      </footer>
    </div>
  );
}

export default KitchenDashboard;
