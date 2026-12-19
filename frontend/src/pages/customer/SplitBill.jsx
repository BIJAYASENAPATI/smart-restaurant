import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react";
import { useGetBillBySessionQuery } from "../../redux/api/billApi";
import { useSocket } from "../../socket/SocketProvider";
import SplitBillModal from "../../components/SplitBillModal";

function SplitBill() {
  const sessionId = useSelector((state) => state.session.sessionId);
  const socketState = useSocket();
  const connected = Boolean(socketState?.connected);

  const { data, isLoading, isError, refetch } = useGetBillBySessionQuery(
    sessionId,
    {
      skip: !sessionId,
      pollingInterval: connected ? 60000 : 5000,
    }
  );

  const bill = data?.data;

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
        Loading split options...
      </div>
    );
  }

  if (isError || !bill) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-red-600">
          Unable to load bill for splitting.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={refetch}
            className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold"
          >
            Retry
          </button>
          <Link
            to="/bill"
            className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700"
          >
            Back to Bill
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link
        to="/bill"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft size={16} />
        Back to Bill
      </Link>

      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Split Bill</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {bill.billNumber} · Table {String(bill.table?.tableNumber ?? "--").padStart(2, "0")}
          </p>
        </div>

        <SplitBillModal bill={bill} isModal={false} />
      </div>
    </div>
  );
}

export default SplitBill;
