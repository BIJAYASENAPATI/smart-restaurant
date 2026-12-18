import { useGetMyWaiterRequestsQuery } from "../../redux/api/waiterRequestApi";
import { useSocket } from "../../socket/SocketProvider";
import CallWaiterButton from "../../components/CallWaiterButton";
import SocketStatus from "../../components/SocketStatus";

const statusStyles = {
  pending: "bg-amber-100 text-amber-700",
  accepted: "bg-blue-100 text-blue-700",
  resolved: "bg-green-100 text-green-700",
  cancelled: "bg-gray-100 text-gray-500",
};

function MyRequests() {
  const socketState = useSocket();
  const connected = Boolean(socketState?.connected);

  const { data, isLoading, isError, refetch } = useGetMyWaiterRequestsQuery(
    undefined,
    {
      pollingInterval: connected ? 60000 : 5000,
      refetchOnFocus: true,
      refetchOnReconnect: true,
    }
  );

  const requests = data?.data || [];

  if (isLoading) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-sm text-gray-500">
        Loading service requests...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-white border border-red-200 rounded-2xl p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-red-600">
          Unable to load your service requests.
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            My Service Requests
          </h1>
          <div className="mt-1">
            <SocketStatus className="text-gray-600" />
          </div>
        </div>

        <CallWaiterButton compact />
      </div>

      {requests.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm text-gray-500">
            No service requests yet. Tap Call Waiter if you need water, plates,
            or assistance.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => (
            <div
              key={request.id}
              className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-gray-900 capitalize">
                  {request.requestType.replaceAll("_", " ")}
                </h2>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                    statusStyles[request.status] || "bg-gray-100 text-gray-600"
                  }`}
                >
                  {request.status}
                </span>
              </div>

              {request.message && (
                <p className="text-sm text-gray-600">{request.message}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-gray-500">
                <span>
                  {request.waiter?.name
                    ? `Attended by ${request.waiter.name}`
                    : request.status === "pending"
                      ? "Waiting for a waiter..."
                      : ""}
                </span>
                <span>
                  {new Date(request.requestedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyRequests;
