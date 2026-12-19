import { useEffect, useState } from "react";
import { Wallet, Users, UtensilsCrossed, X } from "lucide-react";
import { useSplitBillMutation } from "../redux/api/billApi";

const formatPaise = (paise) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(Number(paise || 0) / 100);

const SPLIT_METHODS = [
  {
    value: "full",
    title: "Pay Full Bill",
    description: "One guest pays the entire amount",
    icon: Wallet,
  },
  {
    value: "equal",
    title: "Split Equally",
    description: "Divide the total among selected guests",
    icon: Users,
  },
  {
    value: "item_wise",
    title: "Split by Items",
    description: "Pay for individual food items",
    icon: UtensilsCrossed,
  },
];

function SplitBillModal({ bill, onClose, isModal = true }) {
  const guests = bill?.sessionGuests || [];
  const billedItems = [];
  for (const order of bill?.orders || []) {
    for (const item of order.items || []) {
      if (item.status !== "cancelled") {
        billedItems.push(item);
      }
    }
  }

  const [splitType, setSplitType] = useState(bill?.splitType || "equal");
  const [selectedGuestIds, setSelectedGuestIds] = useState(() =>
    guests.map((g) => g.guestId)
  );
  const [fullPayerId, setFullPayerId] = useState(
    () => guests[0]?.guestId || ""
  );

  // Map: { [orderItemId]: { [guestId]: qty } }
  const [itemAllocations, setItemAllocations] = useState(() => {
    const initial = {};
    const defaultGuestId = guests[0]?.guestId;
    for (const item of billedItems) {
      initial[item.id] = {};
      if (defaultGuestId) {
        initial[item.id][defaultGuestId] = item.quantity;
      }
    }
    return initial;
  });

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [splitBill, { isLoading }] = useSplitBillMutation();

  useEffect(() => {
    if (!isModal || !onClose) return;
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isModal, onClose]);

  const toggleGuest = (guestId) => {
    setSelectedGuestIds((prev) =>
      prev.includes(guestId)
        ? prev.filter((id) => id !== guestId)
        : [...prev, guestId]
    );
  };

  const adjustItemQty = (itemId, maxQty, guestId, delta) => {
    setItemAllocations((prev) => {
      const itemMap = { ...(prev[itemId] || {}) };
      const currentTotal = Object.values(itemMap).reduce((s, q) => s + q, 0);
      const currentGuestQty = itemMap[guestId] || 0;
      const nextGuestQty = currentGuestQty + delta;

      if (nextGuestQty < 0) return prev;
      if (delta > 0 && currentTotal + delta > maxQty) return prev;

      itemMap[guestId] = nextGuestQty;
      return { ...prev, [itemId]: itemMap };
    });
  };

  const handleConfirm = async () => {
    setErrorMessage("");
    setSuccessMessage("");

    try {
      if (splitType === "full") {
        if (!fullPayerId) {
          setErrorMessage("Select one paying guest");
          return;
        }
        await splitBill({
          id: bill.id,
          splitType: "full",
          guestIds: [fullPayerId],
        }).unwrap();
      } else if (splitType === "equal") {
        if (selectedGuestIds.length === 0) {
          setErrorMessage("Select at least one guest");
          return;
        }
        await splitBill({
          id: bill.id,
          splitType: "equal",
          guestIds: selectedGuestIds,
        }).unwrap();
      } else {
        const guestItemsMap = new Map();

        for (const item of billedItems) {
          const itemMap = itemAllocations[item.id] || {};
          const totalAllocated = Object.values(itemMap).reduce(
            (s, q) => s + q,
            0
          );

          if (totalAllocated !== item.quantity) {
            setErrorMessage(
              `Please allocate all ${item.quantity} × ${item.name}`
            );
            return;
          }

          for (const [guestId, qty] of Object.entries(itemMap)) {
            if (qty > 0) {
              if (!guestItemsMap.has(guestId)) {
                guestItemsMap.set(guestId, []);
              }
              guestItemsMap.get(guestId).push({
                orderItemId: item.id,
                quantity: qty,
              });
            }
          }
        }

        const allocations = Array.from(guestItemsMap.entries()).map(
          ([guestId, items]) => ({ guestId, items })
        );

        await splitBill({
          id: bill.id,
          splitType: "item_wise",
          allocations,
        }).unwrap();
      }

      setSuccessMessage("Bill split successfully");
    } catch (error) {
      setErrorMessage(error?.data?.message || "Unable to split bill");
    }
  };

  const equalPreviewPerGuest =
    selectedGuestIds.length > 0
      ? Math.floor(Number(bill.grandTotal) / selectedGuestIds.length)
      : 0;

  const content = (
    <div className="space-y-5">
      {isModal && (
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Choose how to pay</h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
            >
              <X size={20} />
            </button>
          )}
        </div>
      )}

      <div className="space-y-2.5">
        {SPLIT_METHODS.map((method) => {
          const Icon = method.icon;
          const active = splitType === method.value;

          return (
            <button
              key={method.value}
              type="button"
              onClick={() => setSplitType(method.value)}
              className={`w-full flex items-center justify-between p-4 rounded-2xl border text-left transition-colors ${
                active
                  ? "border-orange-500 bg-orange-50/70"
                  : "border-gray-200 bg-white hover:bg-gray-50"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`p-2.5 rounded-xl ${
                    active
                      ? "bg-orange-100 text-orange-600"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <p className="font-semibold text-sm text-gray-900">
                    {method.title}
                  </p>
                  <p className="text-xs text-gray-500">{method.description}</p>
                </div>
              </div>

              <span
                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                  active ? "border-orange-600" : "border-gray-300"
                }`}
              >
                {active && (
                  <span className="w-2 h-2 rounded-full bg-orange-600" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="border-t border-gray-100 pt-4 space-y-3">
        {splitType === "full" && (
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-gray-900">
              Select paying guest
            </h3>
            {guests.map((guest) => (
              <label
                key={guest.guestId}
                className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-white cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="fullPayer"
                    checked={fullPayerId === guest.guestId}
                    onChange={() => setFullPayerId(guest.guestId)}
                    className="accent-orange-600"
                  />
                  <span className="text-sm font-medium text-gray-900">
                    {guest.name}
                  </span>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {fullPayerId === guest.guestId
                    ? formatPaise(bill.grandTotal)
                    : formatPaise(0)}
                </span>
              </label>
            ))}
          </div>
        )}

        {splitType === "equal" && (
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-gray-900">Select guests</h3>
            {guests.map((guest) => {
              const checked = selectedGuestIds.includes(guest.guestId);
              return (
                <label
                  key={guest.guestId}
                  className="flex items-center justify-between p-3 rounded-xl border border-gray-200 bg-white cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleGuest(guest.guestId)}
                      className="accent-orange-600 rounded"
                    />
                    <span className="text-sm font-medium text-gray-900">
                      {guest.name}
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-gray-900">
                    {checked
                      ? formatPaise(equalPreviewPerGuest)
                      : formatPaise(0)}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {splitType === "item_wise" && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-gray-900">
              Assign items to guests
            </h3>
            {billedItems.map((item) => {
              const itemMap = itemAllocations[item.id] || {};
              const allocated = Object.values(itemMap).reduce(
                (s, q) => s + q,
                0
              );

              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-gray-200 bg-white space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-900">
                      {item.name} × {item.quantity}
                    </p>
                    <span
                      className={`text-xs font-semibold ${
                        allocated === item.quantity
                          ? "text-green-600"
                          : "text-amber-600"
                      }`}
                    >
                      {allocated}/{item.quantity} assigned
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {guests.map((guest) => {
                      const qty = itemMap[guest.guestId] || 0;
                      return (
                        <div
                          key={guest.guestId}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="font-medium text-gray-700">
                            {guest.name}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                adjustItemQty(
                                  item.id,
                                  item.quantity,
                                  guest.guestId,
                                  -1
                                )
                              }
                              className="w-6 h-6 rounded-lg border border-gray-300 font-bold text-gray-700 hover:bg-gray-50"
                            >
                              -
                            </button>
                            <span className="w-5 text-center font-semibold">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                adjustItemQty(
                                  item.id,
                                  item.quantity,
                                  guest.guestId,
                                  1
                                )
                              }
                              className="w-6 h-6 rounded-lg border border-gray-300 font-bold text-gray-700 hover:bg-gray-50"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {errorMessage && (
        <p className="text-sm font-medium text-red-600">{errorMessage}</p>
      )}

      {successMessage && (
        <p className="text-sm font-medium text-green-600">{successMessage}</p>
      )}

      <button
        type="button"
        onClick={handleConfirm}
        disabled={isLoading || guests.length === 0}
        className="w-full rounded-xl bg-orange-600 hover:bg-orange-700 p-3.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        {isLoading ? "Updating Split..." : "Confirm Split"}
      </button>

      {bill.splits?.length > 0 && (
        <div className="rounded-xl bg-slate-50 border border-gray-200 p-4 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
            Saved Backend Shares
          </p>
          {bill.splits.map((split) => (
            <div
              key={split.id}
              className="flex items-center justify-between text-sm"
            >
              <span className="font-medium text-gray-800">
                {split.guestName}
              </span>
              <span className="font-bold text-gray-900">
                {formatPaise(split.amount)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (!isModal) {
    return content;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-t-2xl sm:rounded-2xl bg-white p-5 max-h-[90vh] overflow-y-auto">
        {content}
      </div>
    </div>
  );
}

export default SplitBillModal;
