import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import WaiterDashboard from "./pages/WaiterDashboard";
import KitchenDashboard from "./pages/KitchenDashboard";

import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to="/login" replace />}
      />

      <Route path="/login" element={<Login />} />

      <Route
        element={
          <ProtectedRoute allowedRoles={["admin"]} />
        }
      >
        <Route
          path="/admin/dashboard"
          element={<AdminDashboard />}
        />
      </Route>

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

      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />
    </Routes>
  );
}

export default App;
