import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download } from "lucide-react";
import { useGetBillByIdQuery } from "../../redux/api/billApi";
import BillSummary from "../../components/BillSummary";

const formatRupees = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(amount || 0));

const formatPaise = (paise) => formatRupees(Number(paise || 0) / 100);

function BillDetails() {
  const { id } = useParams();
  const [downloadError, setDownloadError] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);

  const { data, isLoading, isError, refetch } = useGetBillByIdQuery(id);
  const bill = data?.data;

  const handleDownloadInvoice = async () => {
    if (!bill) return;
    setDownloadError("");
    setIsDownloading(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/bills/${bill.id}/invoice`,
        { credentials: "include" }
      );
      if (!response.ok) throw new Error("Invoice download failed");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `bill-${bill.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setDownloadError(error.message || "Unable to download invoice");
    } finally {
      setIsDownloading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
        Loading bill details...
      </div>
    );
  }

  if (isError || !bill) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-red-600">
          Unable to load bill details.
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
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/billing"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={16} />
          Back to Billing
        </Link>

        <button
          type="button"
          onClick={handleDownloadInvoice}
          disabled={isDownloading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold disabled:opacity-50"
        >
          <Download size={16} />
          {isDownloading ? "Downloading..." : "Download Invoice"}
        </button>
      </div>

      {downloadError && (
        <p className="text-sm font-medium text-red-600">{downloadError}</p>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{bill.billNumber}</h1>
          <p className="text-xs text-gray-500 mt-1">
            Table{" "}
            {String(bill.table?.tableNumber ?? bill.tableId).padStart(2, "0")}{" "}
            · Session #{bill.sessionId} ·{" "}
            {new Date(bill.generatedAt).toLocaleString("en-IN")}
          </p>
        </div>

        <span className="px-3 py-1 rounded-full text-xs font-semibold capitalize bg-orange-100 text-orange-700">
          {bill.status.replaceAll("_", " ")}
        </span>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-gray-900">Included Orders</h2>

          {(bill.orders || []).map((order) => (
            <div
              key={order.id}
              className="rounded-xl border border-gray-100 bg-slate-50 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-gray-600">
                <span>{order.orderNumber}</span>
                <span className="capitalize">{order.orderStatus}</span>
              </div>

              <div className="divide-y divide-gray-200/70">
                {(order.items || []).map((item) => (
                  <div
                    key={item.id}
                    className="py-1.5 flex items-center justify-between text-sm"
                  >
                    <span className="text-gray-800">
                      {item.quantity} × {item.name}
                    </span>
                    <span className="font-medium text-gray-900">
                      {formatRupees(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-5">
          <BillSummary bill={bill} />

          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3">
            <h2 className="text-base font-bold text-gray-900 capitalize">
              Guest Shares ({bill.splitType.replaceAll("_", " ")})
            </h2>

            {!bill.splits?.length ? (
              <p className="text-sm text-gray-500">
                No split configured yet. Full bill awaits settlement.
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {bill.splits.map((split) => (
                  <div
                    key={split.id}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className="font-semibold text-gray-900">
                        {split.guestName}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {split.status.replaceAll("_", " ")}
                      </p>
                    </div>
                    <span className="font-bold text-gray-900">
                      {formatPaise(split.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default BillDetails;
