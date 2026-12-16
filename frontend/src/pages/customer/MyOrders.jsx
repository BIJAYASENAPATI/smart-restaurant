import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { ClipboardList } from "lucide-react";
import { useGetSessionOrdersQuery } from "../../redux/api/orderApi";
import OrderCard from "../../components/customer/OrderCard";

function MyOrders() {
  const { sessionId, tableNumber } = useSelector((state) => state.session);

  const { data, isLoading, isError, refetch } = useGetSessionOrdersQuery(
    sessionId,
    {
      skip: !sessionId,
      pollingInterval: 10000,
    }
  );

  const orders = data?.orders || [];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-gray-900">My Orders</h1>
        <p className="text-xs text-gray-500">
          Table {tableNumber ? String(tableNumber).padStart(2, "0") : "--"} ·
          Current dining session
        </p>
      </div>

      {isLoading && (
        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-sm text-gray-500">
          Loading your orders...
        </div>
      )}

      {isError && (
        <div className="bg-white border border-red-200 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-medium text-red-600">
            Unable to load orders.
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

      {!isLoading && !isError && orders.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center space-y-3">
          <ClipboardList className="mx-auto text-gray-400" size={32} />
          <p className="font-semibold text-gray-800">No orders placed yet</p>
          <Link
            to="/menu"
            className="inline-block bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold px-4 py-2 rounded-xl"
          >
            Browse Menu
          </Link>
        </div>
      )}

      {!isLoading && !isError && orders.length > 0 && (
        <div className="space-y-3">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}

export default MyOrders;
