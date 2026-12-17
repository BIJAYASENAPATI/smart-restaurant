import { Navigate, Outlet } from "react-router-dom";
import { useGetMeQuery } from "../redux/api/authApi";
import SocketProvider from "../socket/SocketProvider";

const ROLE_ROUTES = {
  admin: "/admin/dashboard",
  waiter: "/waiter/dashboard",
  kitchen: "/kitchen/dashboard",
};

const ProtectedRoute = ({ allowedRoles }) => {
  const { data, isLoading, isError, error } = useGetMeQuery();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300">
        Checking authentication...
      </div>
    );
  }

  if (isError) {
    if (error?.status === 401) {
      return <Navigate to="/login" replace />;
    }

    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-red-400">
        Unable to verify session.
      </div>
    );
  }

  const user = data?.user;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to={ROLE_ROUTES[user.role] || "/login"}
        replace
      />
    );
  }

  return (
    <SocketProvider
      connectionType="staff"
      identityKey={`staff:${user.id}:${user.role}:${user.kitchenStation || ""}`}
    >
      <Outlet />
    </SocketProvider>
  );
};

export default ProtectedRoute;
