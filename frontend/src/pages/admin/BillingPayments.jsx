import { Wallet } from "lucide-react";

function BillingPayments() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6">
      <div className="flex items-center gap-3">
        <Wallet size={28} className="text-orange-600" />
        <h1 className="text-2xl font-bold">Billing &amp; Payments</h1>
      </div>

      <p className="text-gray-500 mt-3">
        View customer bills, split payments, and Razorpay transactions.
      </p>

      <div className="mt-8 p-10 border-2 border-dashed border-gray-200 rounded-xl text-center">
        <p className="text-gray-500">
          Billing and payment features will be implemented in Phases 11–12.
        </p>
      </div>
    </div>
  );
}

export default BillingPayments;
