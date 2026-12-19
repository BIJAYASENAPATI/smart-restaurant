import { useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Download, Users, Receipt } from "lucide-react";
import BillSummary from "../../components/BillSummary";
import CallWaiterButton from "../../components/CallWaiterButton";
import { useGetBillBySessionQuery } from "../../redux/api/billApi";
import { useSocket } from "../../socket/SocketProvider";

const formatRupees = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(amount || 0));

const formatPaise = (paise) => formatRupees(Number(paise || 0) / 100);

function Bill() {
  const navigate = useNavigate();
  const [downloadError, setDownloadError] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);

  const { sessionId, guestToken } = useSelector((state) => state.session);
  const socketState = useSocket();
  const connected = Boolean(socketState?.connected);

  const { data, isLoading, isError, error, refetch } = useGetBillBySessionQuery(
    sessionId,
    {
      skip: !sessionId,
      pollingInterval: connected ? 60000 : 5000,
      refetchOnFocus: true,
      refetchOnReconnect: true,
    }
  );

  const bill = data?.data;

  const handleDownloadInvoice = async () => {
    if (!bill) return;
    setDownloadError("");
    setIsDownloading(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/bills/${bill.id}/invoice`,
        {
          headers: guestToken
            ? { Authorization: `Bearer ${guestToken}` }
            : undefined,
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error("Unable to download invoice");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `bill-${bill.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(err.message || "Unable to download invoice");
    } finally {
      setIsDownloading(false);
    }
  };

  if (!sessionId) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center text-sm text-gray-500">
        No active dining session.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
        Loading your bill...
      </div>
    );
  }

  if (isError && error?.status !== 404) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-red-600">
          Unable to load bill.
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

  if (!bill) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center mx-auto">
          <Receipt size={22} />
        </div>
        <h1 className="text-xl font-bold text-gray-900">Your Bill</h1>
        <p className="text-sm text-gray-500">
          Your final bill has not been generated yet. Please request your bill
          from a waiter once your food has been served.
        </p>
        <div className="flex justify-center">
          <CallWaiterButton />
        </div>
      </div>
    );
  }

  const billedItems = [];
  for (const order of bill.orders || []) {
    for (const item of order.items || []) {
      if (item.status !== "cancelled") {
        billedItems.push(item);
      }
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
        <div className="flex items-start justify-between gap-2 pb-4 border-b border-gray-100">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Your Bill</h1>
            <p className="text-xs text-gray-500 mt-0.5">{bill.billNumber}</p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize bg-orange-100 text-orange-700">
            {bill.status.replaceAll("_", " ")}
          </span>
        </div>

        <div className="divide-y divide-gray-100 mt-2">
          {billedItems.map((item) => (
            <div
              key={item.id}
              className="py-3 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {item.name}
                </p>
                <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
              </div>
              <span className="text-sm font-semibold text-gray-900">
                {formatRupees(item.lineTotal)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <BillSummary bill={bill} />

      {bill.splits?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-2">
          <h2 className="text-sm font-bold text-gray-900 capitalize">
            Split Breakdown ({bill.splitType.replaceAll("_", " ")})
          </h2>
          <div className="divide-y divide-gray-100">
            {bill.splits.map((split) => (
              <div
                key={split.id}
                className="py-2.5 flex items-center justify-between text-sm"
              >
                <span className="font-medium text-gray-800">
                  {split.guestName}
                </span>
                <span className="font-semibold text-gray-900">
                  {formatPaise(split.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {downloadError && (
        <p className="text-sm text-red-600 font-medium">{downloadError}</p>
      )}

      <div className="space-y-2.5">
        <button
          type="button"
          disabled
          className="w-full rounded-xl bg-gray-200 text-gray-500 p-3.5 text-sm font-semibold cursor-not-allowed"
        >
          Online Payment — Coming in Phase 12
        </button>

        {bill.status === "unpaid" && (
          <button
            type="button"
            onClick={() => navigate("/bill/split")}
            className="w-full rounded-xl border border-orange-600 text-orange-600 hover:bg-orange-50 p-3.5 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Users size={18} />
            Split Bill
          </button>
        )}

        <button
          type="button"
          onClick={handleDownloadInvoice}
          disabled={isDownloading}
          className="w-full rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-800 p-3.5 text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          <Download size={18} />
          {isDownloading ? "Downloading..." : "Download Invoice"}
        </button>
      </div>
    </div>
  );
}

export default Bill;
