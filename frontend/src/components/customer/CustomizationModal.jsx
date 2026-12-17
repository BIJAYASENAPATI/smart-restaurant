import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Minus, Plus, X } from "lucide-react";
import { addToCart } from "../../redux/slices/cartSlice";

function CustomizationModal({ item, onClose }) {
  const dispatch = useDispatch();

  const [selectedOptions, setSelectedOptions] = useState({});
  const [selectedAddOns, setSelectedAddOns] = useState({});
  const [instructions, setInstructions] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!item) return;

    const defaults = {};
    (item.customizations || []).forEach((group) => {
      if (group.required && group.options?.length > 0) {
        defaults[group.id] = group.options[0];
      }
    });

    setSelectedOptions(defaults);
    setSelectedAddOns({});
    setInstructions("");
    setQuantity(1);
    setError("");
  }, [item]);

  if (!item) return null;

  const availableAddOns = (item.addOns || []).filter(
    (addOn) => addOn.isAvailable !== false
  );

  const handleSelectOption = (groupId, option) => {
    setSelectedOptions((prev) => ({
      ...prev,
      [groupId]: option,
    }));
  };

  const handleToggleAddOn = (addOn) => {
    setSelectedAddOns((prev) => {
      const next = { ...prev };
      if (next[addOn.id]) {
        delete next[addOn.id];
      } else {
        next[addOn.id] = addOn;
      }
      return next;
    });
  };

  const optionExtra = Object.values(selectedOptions).reduce(
    (sum, opt) => sum + Number(opt.extraPrice || 0),
    0
  );
  const addOnExtra = Object.values(selectedAddOns).reduce(
    (sum, addOn) => sum + Number(addOn.price || 0),
    0
  );
  const totalPrice =
    (Number(item.price) + optionExtra + addOnExtra) * quantity;

  const handleConfirm = () => {
    const missingRequired = (item.customizations || []).find(
      (group) => group.required && !selectedOptions[group.id]
    );

    if (missingRequired) {
      setError(`Please select an option for ${missingRequired.name}`);
      return;
    }

    const customization = [
      ...Object.values(selectedOptions).map((opt) => ({
        optionId: opt.id,
        name: opt.name,
        price: Number(opt.extraPrice || 0),
      })),
      ...Object.values(selectedAddOns).map((addOn) => ({
        optionId: addOn.id,
        name: addOn.name,
        price: Number(addOn.price || 0),
      })),
    ];

    dispatch(
      addToCart({
        menuItemId: item.id,
        name: item.name,
        image: item.image,
        unitPrice: Number(item.price),
        quantity,
        customization,
        instructions: instructions.trim(),
      })
    );

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-white px-5 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{item.name}</h2>
            <p className="text-xs text-gray-500">
              Base price: ₹{Number(item.price).toLocaleString("en-IN")}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization"
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600">
              {error}
            </div>
          )}

          {(item.customizations || []).map((group) => (
            <div key={group.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">
                  {group.name}
                </h3>
                {group.required && (
                  <span className="text-[11px] font-medium text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                    Required
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {(group.options || []).map((opt) => {
                  const checked = selectedOptions[group.id]?.id === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer text-sm ${
                        checked
                          ? "border-orange-500 bg-orange-50/50"
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name={`group-${group.id}`}
                          checked={checked}
                          onChange={() => handleSelectOption(group.id, opt)}
                          className="text-orange-600"
                        />
                        <span className="font-medium text-gray-800">
                          {opt.name}
                        </span>
                      </div>

                      <span className="text-xs text-gray-600">
                        {Number(opt.extraPrice) > 0
                          ? `+₹${Number(opt.extraPrice).toLocaleString("en-IN")}`
                          : "Included"}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          {availableAddOns.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-900">Add-ons</h3>

              <div className="space-y-2">
                {availableAddOns.map((addOn) => {
                  const checked = Boolean(selectedAddOns[addOn.id]);
                  return (
                    <label
                      key={addOn.id}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer text-sm ${
                        checked
                          ? "border-orange-500 bg-orange-50/50"
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleAddOn(addOn)}
                          className="rounded text-orange-600"
                        />
                        <span className="font-medium text-gray-800">
                          {addOn.name}
                        </span>
                      </div>

                      <span className="text-xs text-gray-600">
                        +₹{Number(addOn.price).toLocaleString("en-IN")}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-1.5">
              Special Instructions
            </label>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g. Less spicy, no onions..."
              maxLength={200}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-sm font-semibold text-gray-900">
              Quantity
            </span>
            <div className="inline-flex items-center border border-gray-300 rounded-xl">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-2 text-gray-600 hover:text-gray-900"
              >
                <Minus size={15} />
              </button>
              <span className="px-3 text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="Increase quantity"
                className="p-2 text-gray-600 hover:text-gray-900"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 rounded-xl text-sm transition-colors"
          >
            Add to Cart · ₹{totalPrice.toLocaleString("en-IN")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CustomizationModal;
