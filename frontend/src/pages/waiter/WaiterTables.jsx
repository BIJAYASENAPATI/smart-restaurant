import { useState } from "react";
import { Armchair, BellRing, Users, ShoppingBag, Receipt } from "lucide-react";
import { useGetAllTablesQuery } from "../../redux/api/tableApi";
import { useGetAllWaiterRequestsQuery } from "../../redux/api/waiterRequestApi";
import { useGetAllOrdersQuery } from "../../redux/api/orderApi";
import {
  useGenerateBillMutation,
  useGetAllBillsQuery,
} from "../../redux/api/billApi";
import { useSocket } from "../../socket/SocketProvider";

const STATUS_STYLES = {
  available: "border-green-200 bg-green-50/60 text-green-700",
  occupied: "border-orange-200 bg-orange-50/60 text-orange-700",
  reserved: "border-purple-200 bg-purple-50/60 text-purple-700",
  maintenance: "border-gray-200 bg-gray-100 text-gray-600",
};

function WaiterTables() {
  const [billError, setBillError] = useState("");
  const socketState = useSocket();
  const connected = Boolean(socketState?.connected);

  const { data: tablesData, isLoading, isError, refetch } = useGetAllTablesQuery(
    undefined,
    {
      pollingInterval: connected ? 60000 : 5000,
      refetchOnFocus: true,
      refetchOnReconnect: true,
    }
  );

  const { data: requestsData } = useGetAllWaiterRequestsQuery("all", {
    pollingInterval: connected ? 60000 : 5000,
  });

  const { data: ordersData } = useGetAllOrdersQuery(undefined, {
    pollingInterval: connected ? 60000 : 5000,
  });

  const { data: billsData } = useGetAllBillsQuery("all", {
    pollingInterval: connected ? 60000 : 5000,
  });

  const [generateBill, { isLoading: isGeneratingBill }] =
    useGenerateBillMutation();

  const tables = tablesData?.tables || [];
  const requests = requestsData?.data || [];
  const orders = ordersData?.orders || [];
  const bills = billsData?.data || [];

  const billBySession = new Map(bills.map((b) => [b.sessionId, b]));

  const handleGenerateBill = async (sessionId) => {
    setBillError("");
    try {
      await generateBill({ sessionId }).unwrap();
    } catch (error) {
      setBillError(error?.data?.message || "Unable to generate bill");
    }
  };

  const activeRequestsByTable = requests.reduce((acc, req) => {
    if (["pending", "accepted"].includes(req.status)) {
      acc[req.tableId] = (acc[req.tableId] || 0) + 1;
    }
    return acc;
  }, {});

  const activeOrdersByTable = orders.reduce((acc, order) => {
    if (!["completed", "cancelled"].includes(order.orderStatus)) {
      acc[order.tableId] = (acc[order.tableId] || 0) + 1;
    }
    return acc;
  }, {});

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
        Loading tables...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-red-600">
          Unable to load tables.
        </p>
        <button
          type="button"
          onClick={refetch}
          className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Restaurant Floor
          </h1>
          <p className="text-sm text-gray-500">
            {tables.length} tables · Orange bell indicates active service
            requests
          </p>
        </div>
      </div>

      {billError && (
        <p className="text-sm font-medium text-red-600">{billError}</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tables.map((table) => {
          const activeSession = table.sessions?.[0];
          const guestCount = activeSession?.guests?.length || 0;
          const requestCount = activeRequestsByTable[table.id] || 0;
          const orderCount = activeOrdersByTable[table.id] || 0;
          const sessionBill = activeSession
            ? billBySession.get(activeSession.id)
            : null;

          return (
            <div
              key={table.id}
              className={`rounded-2xl border p-5 bg-white shadow-sm space-y-3 ${
                requestCount > 0 ? "border-orange-400 ring-1 ring-orange-200" : "border-gray-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`p-2 rounded-xl border ${
                      STATUS_STYLES[table.status] || STATUS_STYLES.available
                    }`}
                  >
                    {requestCount > 0 ? (
                      <BellRing size={18} className="text-orange-600" />
                    ) : (
                      <Armchair size={18} />
                    )}
                  </div>
                  <div>
                    <h2 className="font-bold text-gray-900">
                      Table {String(table.tableNumber).padStart(2, "0")}
                    </h2>
                    <p className="text-xs text-gray-500">
                      Capacity: {table.capacity}
                    </p>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${
                    STATUS_STYLES[table.status] || STATUS_STYLES.available
                  }`}
                >
                  {table.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-gray-600">
                <span className="inline-flex items-center gap-1">
                  <Users size={14} />
                  {guestCount} {guestCount === 1 ? "guest" : "guests"}
                </span>

                <span className="inline-flex items-center gap-1">
                  <ShoppingBag size={14} />
                  {orderCount} active {orderCount === 1 ? "order" : "orders"}
                </span>

                {requestCount > 0 && (
                  <span className="inline-flex items-center gap-1 text-orange-600 font-semibold">
                    <BellRing size={14} />
                    {requestCount} {requestCount === 1 ? "request" : "requests"}
                  </span>
                )}
              </div>

              {activeSession && (
                <div className="pt-2 border-t border-gray-100">
                  {sessionBill ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-600">
                      <Receipt size={14} />
                      Bill Generated ({sessionBill.billNumber})
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isGeneratingBill}
                      onClick={() => handleGenerateBill(activeSession.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      <Receipt size={14} />
                      Generate Final Bill
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default WaiterTables;
