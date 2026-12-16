import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import WaiterDashboard from "./pages/WaiterDashboard";
import KitchenDashboard from "./pages/KitchenDashboard";
import JoinTable from "./pages/customer/JoinTable";
import CustomerMenu from "./pages/customer/CustomerMenu";

import ProtectedRoute from "./components/ProtectedRoute";
import AdminLayout from "./layouts/AdminLayout";

import AdminDashboard from "./pages/admin/AdminDashboard";
import LiveTables from "./pages/admin/LiveTables";
import MenuManagement from "./pages/admin/MenuManagement";
import Categories from "./pages/admin/Categories";
import OrderManagement from "./pages/admin/OrderManagement";
import Kitchen from "./pages/admin/Kitchen";
import StaffManagement from "./pages/admin/StaffManagement";
import BillingPayments from "./pages/admin/BillingPayments";
import Reports from "./pages/admin/Reports";
import RestaurantSettings from "./pages/admin/RestaurantSettings";

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/"
        element={<Navigate to="/login" replace />}
      />

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/table/:qrToken"
        element={<JoinTable />}
      />

      <Route
        path="/customer/menu"
        element={<CustomerMenu />}
      />

      {/* Admin Protected Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["admin"]} />
        }
      >
        <Route path="/admin" element={<AdminLayout />}>
          <Route
            index
            element={<Navigate to="dashboard" replace />}
          />

          <Route path="dashboard" element={<AdminDashboard />} />

          <Route path="tables" element={<LiveTables />} />

          <Route path="menu" element={<MenuManagement />} />

          <Route path="categories" element={<Categories />} />

          <Route path="orders" element={<OrderManagement />} />

          <Route path="kitchen" element={<Kitchen />} />

          <Route path="staff" element={<StaffManagement />} />

          <Route path="billing" element={<BillingPayments />} />

          <Route path="reports" element={<Reports />} />

          <Route path="settings" element={<RestaurantSettings />} />

          <Route
            path="*"
            element={<Navigate to="/admin/dashboard" replace />}
          />
        </Route>
      </Route>

      {/* Waiter Protected Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["waiter"]} />
        }
      >
        <Route
          path="/waiter/dashboard"
          element={<WaiterDashboard />}
        />
      </Route>

      {/* Kitchen Protected Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["kitchen"]} />
        }
      >
        <Route
          path="/kitchen/dashboard"
          element={<KitchenDashboard />}
        />
      </Route>

      {/* Invalid Routes */}
      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />
    </Routes>
  );
}

export default App;
