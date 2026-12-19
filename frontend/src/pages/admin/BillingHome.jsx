import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Receipt,
  Wallet,
  Clock,
  FileText,
  Search,
  Download,
  ChevronRight,
} from "lucide-react";
import { useGetAllBillsQuery } from "../../redux/api/billApi";
import { useSocket } from "../../socket/SocketProvider";

const formatPaise = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(paise || 0) / 100);

const STATUS_BADGE = {
  unpaid: "bg-amber-100 text-amber-700",
  partially_paid: "bg-blue-100 text-blue-700",
  paid: "bg-green-100 text-green-700",
  cancelled: "bg-gray-100 text-gray-500",
};

function BillingHome() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [downloadError, setDownloadError] = useState("");

  const socketState = useSocket();
  const connected = Boolean(socketState?.connected);

  const { data, isLoading, isError, refetch } = useGetAllBillsQuery("all", {
    pollingInterval: connected ? 60000 : 5000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const bills = data?.data || [];
  const validBills = bills.filter((bill) => bill.status !== "cancelled");

  const totalBilled = validBills.reduce(
    (sum, bill) => sum + Number(bill.grandTotal),
    0
  );
  const totalCollected = validBills.reduce(
    (sum, bill) => sum + Number(bill.paidAmount),
    0
  );
  const outstandingAmount = validBills.reduce(
    (sum, bill) => sum + Number(bill.remainingAmount),
    0
  );

  const filteredBills = bills.filter((bill) => {
    const matchesStatus =
      statusFilter === "all" || bill.status === statusFilter;
    const term = search.trim().toLowerCase();
    const tableStr = String(bill.table?.tableNumber ?? bill.tableId ?? "");
    const matchesSearch =
      !term ||
      bill.billNumber.toLowerCase().includes(term) ||
      tableStr.includes(term) ||
      `table ${tableStr}`.includes(term);

    return matchesStatus && matchesSearch;
  });

  const handleDownloadInvoice = async (billId) => {
    setDownloadError("");
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/bills/${billId}/invoice`,
        { credentials: "include" }
      );
      if (!response.ok) throw new Error("Invoice download failed");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `bill-${billId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setDownloadError(error.message || "Unable to download invoice");
    }
  };

  const stats = [
    {
      label: "Total Billed",
      value: formatPaise(totalBilled),
      icon: Receipt,
      color: "bg-orange-50 text-orange-600",
    },
    {
      label: "Amount Collected",
      value: formatPaise(totalCollected),
      icon: Wallet,
      color: "bg-green-50 text-green-600",
    },
    {
      label: "Outstanding",
      value: formatPaise(outstandingAmount),
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Total Bills",
      value: validBills.length,
      icon: FileText,
      color: "bg-blue-50 text-blue-600",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Billing & Payments
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Manage restaurant bills and invoices
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-500">
                  {stat.label}
                </span>
                <div className={`p-2.5 rounded-xl ${stat.color}`}>
                  <Icon size={18} />
                </div>
              </div>
              <p className="text-2xl font-bold text-gray-900 mt-3">
                {stat.value}
              </p>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bill number or table..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {["all", "unpaid", "partially_paid", "paid"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize ${
                  statusFilter === st
                    ? "bg-orange-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {st.replaceAll("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {downloadError && (
          <p className="text-sm font-medium text-red-600">{downloadError}</p>
        )}

        {isLoading && (
          <p className="py-8 text-center text-sm text-gray-500">
            Loading bills...
          </p>
        )}

        {isError && (
          <div className="py-8 text-center space-y-2">
            <p className="text-sm font-semibold text-red-600">
              Unable to load bills.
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

        {!isLoading && !isError && filteredBills.length === 0 && (
          <p className="py-8 text-center text-sm text-gray-500">
            No bills found.
          </p>
        )}

        <div className="divide-y divide-gray-100">
          {filteredBills.map((bill) => (
            <div
              key={bill.id}
              className="py-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="font-bold text-gray-900">{bill.billNumber}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Table{" "}
                  {String(bill.table?.tableNumber ?? bill.tableId).padStart(
                    2,
                    "0"
                  )}{" "}
                  ·{" "}
                  {new Date(bill.generatedAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="font-bold text-gray-900">
                    {formatPaise(bill.grandTotal)}
                  </p>
                  <span
                    className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                      STATUS_BADGE[bill.status] || "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {bill.status.replaceAll("_", " ")}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadInvoice(bill.id)}
                  title="Download Invoice"
                  className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50"
                >
                  <Download size={16} />
                </button>

                <Link
                  to={`/admin/billing/${bill.id}`}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-gray-800"
                >
                  Details
                  <ChevronRight size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default BillingHome;
