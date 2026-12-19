const formatMoney = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(paise || 0) / 100);

function BillSummary({ bill }) {
  const taxPercent = bill.taxRateBps ? (bill.taxRateBps / 100).toFixed(1).replace(/\.0$/, "") : null;

  const amounts = [
    {
      label: "Subtotal",
      value: bill.subtotal,
    },
    {
      label: taxPercent ? `Tax (${taxPercent}%)` : "Tax",
      value: bill.tax,
    },
    {
      label: "Discount",
      value: -Number(bill.discount || 0),
    },
  ];

  return (
    <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-gray-900">Bill Summary</h2>

      <div className="space-y-2 text-sm">
        {amounts.map((item) => (
          <div key={item.label} className="flex justify-between">
            <span className="text-gray-500">{item.label}</span>
            <span className="font-medium text-gray-900">
              {formatMoney(item.value)}
            </span>
          </div>
        ))}
      </div>

      <hr className="border-gray-100" />

      <div className="flex justify-between text-lg font-bold text-gray-900">
        <span>Grand Total</span>
        <span className="text-orange-600">{formatMoney(bill.grandTotal)}</span>
      </div>

      <div className="space-y-1.5 pt-1 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">Paid amount</span>
          <span className="font-semibold text-green-600">
            {formatMoney(bill.paidAmount)}
          </span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-500">Remaining amount</span>
          <span className="font-semibold text-gray-900">
            {formatMoney(bill.remainingAmount)}
          </span>
        </div>
      </div>
    </div>
  );
}

export default BillSummary;
