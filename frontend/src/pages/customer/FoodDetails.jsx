import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { ArrowLeft, Clock, Flame, ImageOff, Minus, Plus } from "lucide-react";
import { useGetCustomerMenuItemQuery } from "../../redux/api/customerMenuApi";
import { addToCart } from "../../redux/slices/cartSlice";

function FoodDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { data, isLoading, isError } = useGetCustomerMenuItemQuery(id);
  const item = data?.menuItem;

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

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-500">
        Loading food details...
      </div>
    );
  }

  if (isError || !item) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 text-center space-y-3">
        <p className="text-red-600 font-semibold">Food item unavailable</p>
        <button
          type="button"
          onClick={() => navigate("/menu")}
          className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold"
        >
          Back to Menu
        </button>
      </div>
    );
  }

  const availableAddOns = (item.addOns || []).filter(
    (addOn) => addOn.isAvailable !== false
  );

  const optionExtra = Object.values(selectedOptions).reduce(
    (sum, opt) => sum + Number(opt.extraPrice || 0),
    0
  );
  const addOnExtra = Object.values(selectedAddOns).reduce(
    (sum, addOn) => sum + Number(addOn.price || 0),
    0
  );
  const totalPrice = (Number(item.price) + optionExtra + addOnExtra) * quantity;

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

  const handleAddToCart = () => {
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

    navigate("/menu");
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => navigate("/menu")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft size={16} />
        Back to Menu
      </button>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
        {item.image ? (
          <img
            src={item.image}
            alt={item.name}
            className="w-full h-64 object-cover"
          />
        ) : (
          <div className="h-64 bg-gray-100 flex items-center justify-center">
            <ImageOff className="text-gray-400" size={32} />
          </div>
        )}

        <div className="p-5 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span
                className={`font-semibold ${
                  item.foodType === "veg" ? "text-green-600" : "text-red-600"
                }`}
              >
                ● {item.foodType === "veg" ? "Vegetarian" : "Non-Vegetarian"}
              </span>

              <span className="text-gray-500">{item.category?.name}</span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <h1 className="text-2xl font-bold text-gray-900">{item.name}</h1>
              <span className="text-xl font-bold text-orange-600 shrink-0">
                ₹{Number(item.price).toLocaleString("en-IN")}
              </span>
            </div>

            <p className="text-sm text-gray-600">
              {item.description || "Freshly prepared for your table."}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 pt-1">
              <span className="inline-flex items-center gap-1">
                <Clock size={14} />
                {item.preparationTime} mins
              </span>
              <span className="inline-flex items-center gap-1 capitalize">
                <Flame size={14} />
                {item.spiceLevel}
              </span>
            </div>
          </div>

          {Array.isArray(item.ingredients) && item.ingredients.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Ingredients
              </h2>
              <p className="text-sm text-gray-700 mt-1">
                {item.ingredients.join(", ")}
              </p>
            </div>
          )}

          {Array.isArray(item.allergens) && item.allergens.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Allergens
              </h2>
              <p className="text-sm text-red-600 mt-1">
                {item.allergens.join(", ")}
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-600">
              {error}
            </div>
          )}

          {(item.customizations || []).map((group) => (
            <div key={group.id} className="space-y-2 pt-3 border-t border-gray-100">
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
                          name={`detail-group-${group.id}`}
                          checked={checked}
                          onChange={() =>
                            setSelectedOptions((prev) => ({
                              ...prev,
                              [group.id]: opt,
                            }))
                          }
                          className="text-orange-600"
                        />
                        <span>{opt.name}</span>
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
            <div className="space-y-2 pt-3 border-t border-gray-100">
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
                        <span>{addOn.name}</span>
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

          <div className="pt-3 border-t border-gray-100">
            <label className="block text-sm font-semibold text-gray-900 mb-1.5">
              Special Cooking Instructions
            </label>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g. Less spicy, extra crispy..."
              maxLength={200}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-gray-100">
            <div className="inline-flex items-center border border-gray-300 rounded-xl">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-2.5 text-gray-600 hover:text-gray-900"
              >
                <Minus size={16} />
              </button>
              <span className="px-3 text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="Increase quantity"
                className="p-2.5 text-gray-600 hover:text-gray-900"
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 px-4 rounded-xl text-sm transition-colors"
            >
              Add to Cart · ₹{totalPrice.toLocaleString("en-IN")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FoodDetails;
