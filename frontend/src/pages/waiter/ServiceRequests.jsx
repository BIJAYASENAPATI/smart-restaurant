import { useEffect, useState } from "react";
import { useGetMeQuery } from "../../redux/api/authApi";
import {
  useGetAllWaiterRequestsQuery,
  useAcceptWaiterRequestMutation,
  useResolveWaiterRequestMutation,
} from "../../redux/api/waiterRequestApi";
import { useGenerateBillMutation } from "../../redux/api/billApi";
import { useSocket } from "../../socket/SocketProvider";

const getWaitingMinutes = (requestedAt) => {
  return Math.max(
    0,
    Math.floor((Date.now() - new Date(requestedAt).getTime()) / 60000)
  );
};

const getPriorityInfo = (minutes) => {
  if (minutes >= 5) {
    return { label: "High priority", className: "bg-red-100 text-red-700" };
  }
  if (minutes >= 3) {
    return { label: "Attention", className: "bg-amber-100 text-amber-700" };
  }
  return { label: "Normal", className: "bg-gray-100 text-gray-700" };
};

function ServiceRequests() {
  const [status, setStatus] = useState("pending");
  const [errorMessage, setErrorMessage] = useState("");
  const [nowTick, setNowTick] = useState(0);

  const { data: meData } = useGetMeQuery();
  const user = meData?.user;

  const socketState = useSocket();
  const connected = Boolean(socketState?.connected);

  useEffect(() => {
    const timer = setInterval(() => setNowTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const { data, isLoading, isError, refetch } = useGetAllWaiterRequestsQuery(
    status,
    {
      pollingInterval: connected ? 60000 : 5000,
      refetchOnFocus: true,
      refetchOnReconnect: true,
    }
  );

  const [acceptRequest, { isLoading: accepting }] =
    useAcceptWaiterRequestMutation();
  const [resolveRequest, { isLoading: resolving }] =
    useResolveWaiterRequestMutation();
  const [generateBill, { isLoading: generatingBill }] =
    useGenerateBillMutation();

  const requests = data?.data || [];

  const handleAccept = async (id) => {
    setErrorMessage("");
    try {
      await acceptRequest(id).unwrap();
    } catch (error) {
      setErrorMessage(error?.data?.message || "Unable to accept request");
      refetch();
    }
  };

  const handleResolve = async (id) => {
    setErrorMessage("");
    try {
      await resolveRequest(id).unwrap();
    } catch (error) {
      setErrorMessage(error?.data?.message || "Unable to resolve request");
      refetch();
    }
  };

  const handleGenerateAndResolve = async (request) => {
    setErrorMessage("");
    try {
      await generateBill({ sessionId: request.sessionId }).unwrap();
      await resolveRequest(request.id).unwrap();
    } catch (error) {
      setErrorMessage(
        error?.data?.message || "Unable to generate bill for this session"
      );
      refetch();
    }
  };

  return (
    <div className="space-y-5" data-tick={nowTick}>
      <h1 className="text-2xl font-bold text-gray-900">Service Requests</h1>

      <div className="flex flex-wrap gap-2">
        {["all", "pending", "accepted", "resolved"].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setStatus(item)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize transition-colors ${
              status === item
                ? "bg-orange-600 text-white"
                : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {errorMessage && (
        <p className="text-sm font-medium text-red-600">{errorMessage}</p>
      )}

      {isLoading && (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
          Loading requests...
        </div>
      )}

      {isError && (
        <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-red-600">
            Unable to load requests.
          </p>
          <button
            type="button"
            onClick={refetch}
            className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && requests.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
          No service requests found.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {requests.map((request) => {
          const mins = getWaitingMinutes(request.requestedAt);
          const priority = getPriorityInfo(mins);

          return (
            <div
              key={request.id}
              className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-gray-900">
                  Table {String(request.table?.tableNumber ?? "--").padStart(2, "0")}
                </h2>

                <div className="flex items-center gap-2">
                  {["pending", "accepted"].includes(request.status) && (
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${priority.className}`}
                    >
                      {priority.label} · {mins}m
                    </span>
                  )}
                  <span className="text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {request.status}
                  </span>
                </div>
              </div>

              <h3 className="font-semibold text-orange-600 capitalize">
                {request.requestType.replaceAll("_", " ")}
              </h3>

              {request.message && (
                <p className="text-sm text-gray-600">{request.message}</p>
              )}

              <p className="text-xs text-gray-500">
                Assigned waiter: {request.waiter?.name || "Unassigned"}
              </p>

              {request.status === "pending" && (
                <button
                  type="button"
                  onClick={() => handleAccept(request.id)}
                  disabled={accepting}
                  className="w-full rounded-xl bg-orange-600 hover:bg-orange-700 p-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Accept Request
                </button>
              )}

              {request.status === "accepted" &&
                String(request.assignedWaiter) === String(user?.id) && (
                  <div className="space-y-2">
                    {request.requestType === "request_bill" && (
                      <button
                        type="button"
                        onClick={() => handleGenerateAndResolve(request)}
                        disabled={generatingBill || resolving}
                        className="w-full rounded-xl bg-orange-600 hover:bg-orange-700 p-3 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        {generatingBill
                          ? "Generating Bill..."
                          : "Generate Final Bill & Resolve"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleResolve(request.id)}
                      disabled={resolving || generatingBill}
                      className="w-full rounded-xl bg-green-600 hover:bg-green-700 p-3 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      Mark Resolved
                    </button>
                  </div>
                )}

              {request.status === "resolved" && (
                <p className="text-xs font-semibold text-green-600">
                  Request completed
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ServiceRequests;
