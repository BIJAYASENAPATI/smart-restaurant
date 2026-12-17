import { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useGetSessionQuery } from "../../redux/api/sessionApi";
import { clearSession } from "../../redux/slices/sessionSlice";
import { clearCart } from "../../redux/slices/cartSlice";
import SocketProvider from "../../socket/SocketProvider";

function GuestProtectedRoute() {
  const dispatch = useDispatch();
  const { guestToken, sessionId, guestId } = useSelector(
    (state) => state.session
  );

  const { data, isLoading, isError, error } = useGetSessionQuery(
    {
      id: sessionId,
      guestToken,
    },
    {
      skip: !guestToken || !sessionId,
      pollingInterval: 10000,
    }
  );

  useEffect(() => {
    if (isError && (error?.status === 401 || error?.status === 403)) {
      sessionStorage.removeItem("guestToken");
      sessionStorage.removeItem("sessionId");
      sessionStorage.removeItem("guestId");
      sessionStorage.removeItem("guestName");
      sessionStorage.removeItem("tableNumber");
      dispatch(clearSession());
      dispatch(clearCart());
    }
  }, [isError, error, dispatch]);

  if (!guestToken || !sessionId) {
    return (
      <div className="min-h-screen bg-orange-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-6 max-w-sm w-full text-center">
          <p className="font-semibold text-gray-900">
            Please scan your restaurant table QR code.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-orange-50 flex items-center justify-center p-6 text-gray-600">
        Checking dining session...
      </div>
    );
  }

  if (isError && (error?.status === 401 || error?.status === 403)) {
    return <Navigate to="/session-ended" replace />;
  }

  if (isError || !data?.session) {
    return (
      <div className="min-h-screen bg-orange-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-red-200 shadow-sm p-6 max-w-sm w-full text-center space-y-2">
          <p className="font-semibold text-red-600">
            Unable to access your dining session.
          </p>
          <p className="text-sm text-gray-500">
            Please contact restaurant staff or scan your table QR code again.
          </p>
        </div>
      </div>
    );
  }

  return (
    <SocketProvider
      connectionType="guest"
      accessToken={guestToken}
      identityKey={`guest:${guestId || sessionId}:${sessionId}`}
    >
      <Outlet />
    </SocketProvider>
  );
}

export default GuestProtectedRoute;
