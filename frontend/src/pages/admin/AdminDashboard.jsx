import {
  IndianRupee,
  ShoppingBag,
  Armchair,
  Clock,
  Users,
  TrendingUp,
} from "lucide-react";

import StatCard from "../../components/admin/StatCard";
import RevenueChart from "../../components/admin/RevenueChart";
import OrderStatusChart from "../../components/admin/OrderStatusChart";
import RecentOrders from "../../components/admin/RecentOrders";
import TableOverview from "../../components/admin/TableOverview";

import { useGetMeQuery } from "../../redux/api/authApi";

const stats = [
  {
    title: "Today's Revenue",
    value: "₹24,500",
    icon: IndianRupee,
    description: "Total successful sales",
    iconColor: "text-green-600",
    iconBg: "bg-green-100",
  },
  {
    title: "Today's Orders",
    value: "98",
    icon: ShoppingBag,
    description: "Orders placed today",
    iconColor: "text-blue-600",
    iconBg: "bg-blue-100",
  },
  {
    title: "Active Tables",
    value: "12 / 20",
    icon: Armchair,
    description: "60% table occupancy",
    iconColor: "text-purple-600",
    iconBg: "bg-purple-100",
  },
  {
    title: "Pending Orders",
    value: "8",
    icon: Clock,
    description: "Awaiting action",
    iconColor: "text-orange-600",
    iconBg: "bg-orange-100",
  },
  {
    title: "Available Staff",
    value: "14",
    icon: Users,
    description: "Available staff members",
    iconColor: "text-cyan-600",
    iconBg: "bg-cyan-100",
  },
  {
    title: "Average Order Value",
    value: "₹250",
    icon: TrendingUp,
    description: "Revenue per order",
    iconColor: "text-green-600",
    iconBg: "bg-green-100",
  },
];

function AdminDashboard() {
  const { data } = useGetMeQuery();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
          Welcome back, {data?.user?.name || "Admin"}!
        </h1>

        <p className="text-gray-500 mt-1">
          Here's what's happening in your restaurant today.
        </p>

        <p className="text-xs text-orange-600 mt-2">
          Dashboard preview — sample data
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <StatCard
            key={stat.title}
            {...stat}
          />
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <RevenueChart />

        <OrderStatusChart />
      </div>

      {/* Recent Orders */}
      <RecentOrders />

      {/* Table Overview */}
      <TableOverview />
    </div>
  );
}

export default AdminDashboard;
