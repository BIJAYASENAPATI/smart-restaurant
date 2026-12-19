import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import WaiterLayout from "./layouts/WaiterLayout";
import WaiterDashboard from "./pages/waiter/WaiterDashboard";
import ServiceRequests from "./pages/waiter/ServiceRequests";
import WaiterOrders from "./pages/waiter/WaiterOrders";
import WaiterTables from "./pages/waiter/WaiterTables";
import KitchenDashboard from "./pages/kitchen/KitchenDashboard";
import JoinTable from "./pages/customer/JoinTable";
import CustomerMenu from "./pages/customer/CustomerMenu";
import FoodDetails from "./pages/customer/FoodDetails";
import Cart from "./pages/customer/Cart";
import MyOrders from "./pages/customer/MyOrders";
import OrderTracking from "./pages/customer/OrderTracking";
import MyRequests from "./pages/customer/MyRequests";
import Bill from "./pages/customer/Bill";
import SplitBill from "./pages/customer/SplitBill";
import SessionEnded from "./pages/customer/SessionEnded";

import ProtectedRoute from "./components/ProtectedRoute";
import GuestProtectedRoute from "./components/customer/GuestProtectedRoute";
import CustomerLayout from "./components/customer/CustomerLayout";
import AdminLayout from "./layouts/AdminLayout";

import AdminDashboard from "./pages/admin/AdminDashboard";
import LiveTables from "./pages/admin/LiveTables";
import MenuManagement from "./pages/admin/MenuManagement";
import Categories from "./pages/admin/Categories";
import OrderManagement from "./pages/admin/OrderManagement";
import Kitchen from "./pages/admin/Kitchen";
import StaffManagement from "./pages/admin/StaffManagement";
import BillingHome from "./pages/admin/BillingHome";
import BillDetails from "./pages/admin/BillDetails";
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
        path="/session-ended"
        element={<SessionEnded />}
      />

      <Route
        path="/customer/menu"
        element={<Navigate to="/menu" replace />}
      />

      <Route element={<GuestProtectedRoute />}>
        <Route element={<CustomerLayout />}>
          <Route path="/menu" element={<CustomerMenu />} />
          <Route path="/menu/:id" element={<FoodDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/orders" element={<MyOrders />} />
          <Route path="/orders/:id" element={<OrderTracking />} />
          <Route path="/my-requests" element={<MyRequests />} />
          <Route path="/bill" element={<Bill />} />
          <Route path="/bill/split" element={<SplitBill />} />
        </Route>
      </Route>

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

          <Route path="billing" element={<BillingHome />} />
          <Route path="billing/:id" element={<BillDetails />} />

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
        <Route path="/waiter" element={<WaiterLayout />}>
          <Route
            index
            element={<Navigate to="dashboard" replace />}
          />
          <Route path="dashboard" element={<WaiterDashboard />} />
          <Route path="requests" element={<ServiceRequests />} />
          <Route path="orders" element={<WaiterOrders />} />
          <Route path="tables" element={<WaiterTables />} />
          <Route
            path="*"
            element={<Navigate to="/waiter/dashboard" replace />}
          />
        </Route>
      </Route>

      {/* Kitchen Protected Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["kitchen", "admin"]} />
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
