import { useEffect, useState } from "react";
import { Plus, Trash2, Upload, X } from "lucide-react";
import {
  useCreateMenuItemMutation,
  useUpdateMenuItemMutation,
} from "../../redux/api/menuApi";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const makeId = (prefix) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const createEmptyForm = () => ({
  categoryId: "",
  name: "",
  description: "",
  price: "",
  foodType: "veg",
  ingredients: "",
  allergens: "",
  spiceLevel: "mild",
  preparationTime: 15,
  kitchenStation: "Main Kitchen",
  customizations: [],
  addOns: [],
  isAvailable: true,
});

function MenuItemForm({ isOpen, menuItem, categories = [], onClose }) {
  const isEditing = Boolean(menuItem?.id);

  const [form, setForm] = useState(createEmptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");

  const [createMenuItem, { isLoading: isCreating }] =
    useCreateMenuItemMutation();
  const [updateMenuItem, { isLoading: isUpdating }] =
    useUpdateMenuItemMutation();

  const isLoading = isCreating || isUpdating;

  useEffect(() => {
    if (!isOpen) return;

    if (menuItem) {
      setForm({
        categoryId: String(menuItem.categoryId || ""),
        name: menuItem.name || "",
        description: menuItem.description || "",
        price: menuItem.price !== undefined ? String(menuItem.price) : "",
        foodType: menuItem.foodType || "veg",
        ingredients: Array.isArray(menuItem.ingredients)
          ? menuItem.ingredients.join(", ")
          : "",
        allergens: Array.isArray(menuItem.allergens)
          ? menuItem.allergens.join(", ")
          : "",
        spiceLevel: menuItem.spiceLevel || "mild",
        preparationTime: menuItem.preparationTime ?? 15,
        kitchenStation: menuItem.kitchenStation || "Main Kitchen",
        customizations: Array.isArray(menuItem.customizations)
          ? menuItem.customizations.map((group) => ({
              ...group,
              options: Array.isArray(group.options) ? group.options : [],
            }))
          : [],
        addOns: Array.isArray(menuItem.addOns) ? menuItem.addOns : [],
        isAvailable: menuItem.isAvailable ?? true,
      });
      setPreviewUrl(menuItem.image || "");
    } else {
      setForm(createEmptyForm());
      setPreviewUrl("");
    }

    setImageFile(null);
    setError("");
  }, [isOpen, menuItem]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!isOpen) return null;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image must be smaller than 5 MB");
      return;
    }

    setError("");
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const addCustomizationGroup = () => {
    setForm((prev) => ({
      ...prev,
      customizations: [
        ...prev.customizations,
        {
          id: makeId("group"),
          name: "",
          required: false,
          options: [{ id: makeId("opt"), name: "", extraPrice: 0 }],
        },
      ],
    }));
  };

  const updateCustomizationGroup = (groupIndex, patch) => {
    setForm((prev) => ({
      ...prev,
      customizations: prev.customizations.map((group, idx) =>
        idx === groupIndex ? { ...group, ...patch } : group
      ),
    }));
  };

  const removeCustomizationGroup = (groupIndex) => {
    setForm((prev) => ({
      ...prev,
      customizations: prev.customizations.filter(
        (_, idx) => idx !== groupIndex
      ),
    }));
  };

  const addCustomizationOption = (groupIndex) => {
    setForm((prev) => ({
      ...prev,
      customizations: prev.customizations.map((group, idx) =>
        idx === groupIndex
          ? {
              ...group,
              options: [
                ...group.options,
                { id: makeId("opt"), name: "", extraPrice: 0 },
              ],
            }
          : group
      ),
    }));
  };

  const updateCustomizationOption = (groupIndex, optIndex, patch) => {
    setForm((prev) => ({
      ...prev,
      customizations: prev.customizations.map((group, gIdx) =>
        gIdx === groupIndex
          ? {
              ...group,
              options: group.options.map((opt, oIdx) =>
                oIdx === optIndex ? { ...opt, ...patch } : opt
              ),
            }
          : group
      ),
    }));
  };

  const removeCustomizationOption = (groupIndex, optIndex) => {
    setForm((prev) => ({
      ...prev,
      customizations: prev.customizations.map((group, gIdx) =>
        gIdx === groupIndex
          ? {
              ...group,
              options: group.options.filter((_, oIdx) => oIdx !== optIndex),
            }
          : group
      ),
    }));
  };

  const addExtraItem = () => {
    setForm((prev) => ({
      ...prev,
      addOns: [
        ...prev.addOns,
        { id: makeId("addon"), name: "", price: 0, isAvailable: true },
      ],
    }));
  };

  const updateExtraItem = (index, patch) => {
    setForm((prev) => ({
      ...prev,
      addOns: prev.addOns.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      ),
    }));
  };

  const removeExtraItem = (index) => {
    setForm((prev) => ({
      ...prev,
      addOns: prev.addOns.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.categoryId) {
      setError("Please select a category");
      return;
    }

    if (form.name.trim().length < 2) {
      setError("Food item name must be at least 2 characters");
      return;
    }

    const numericPrice = Number(form.price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError("Please enter a valid non-negative price");
      return;
    }

    const sanitizedCustomizations = form.customizations.map((group) => ({
      id: group.id || makeId("group"),
      name: group.name.trim(),
      required: Boolean(group.required),
      options: group.options.map((opt) => ({
        id: opt.id || makeId("opt"),
        name: opt.name.trim(),
        extraPrice: Number(opt.extraPrice) || 0,
      })),
    }));

    for (const group of sanitizedCustomizations) {
      if (!group.name || group.options.length === 0) {
        setError("Each customization group needs a name and at least one option");
        return;
      }
      if (group.options.some((opt) => !opt.name || opt.extraPrice < 0)) {
        setError("All customization options need a name and non-negative price");
        return;
      }
    }

    const sanitizedAddOns = form.addOns.map((addOn) => ({
      id: addOn.id || makeId("addon"),
      name: addOn.name.trim(),
      price: Number(addOn.price) || 0,
      isAvailable: Boolean(addOn.isAvailable),
    }));

    if (sanitizedAddOns.some((addOn) => !addOn.name || addOn.price < 0)) {
      setError("All add-ons need a name and non-negative price");
      return;
    }

    const formData = new FormData();
    formData.append("categoryId", form.categoryId);
    formData.append("name", form.name.trim());
    formData.append("description", form.description.trim());
    formData.append("price", String(numericPrice));
    formData.append("foodType", form.foodType);
    formData.append("spiceLevel", form.spiceLevel);
    formData.append("preparationTime", String(form.preparationTime));
    formData.append("kitchenStation", form.kitchenStation.trim());
    formData.append(
      "ingredients",
      JSON.stringify(
        form.ingredients
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );
    formData.append(
      "allergens",
      JSON.stringify(
        form.allergens
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );
    formData.append("customizations", JSON.stringify(sanitizedCustomizations));
    formData.append("addOns", JSON.stringify(sanitizedAddOns));
    formData.append("isAvailable", String(form.isAvailable));

    if (imageFile) {
      formData.append("image", imageFile);
    }

    try {
      if (isEditing) {
        await updateMenuItem({
          id: menuItem.id,
          formData,
        }).unwrap();
      } else {
        await createMenuItem(formData).unwrap();
      }

      onClose();
    } catch (err) {
      setError(err?.data?.message || "Failed to save food item");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">
            {isEditing ? "Edit Food Item" : "Add New Food Item"}
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Close modal"
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Basic Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Food Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="e.g. Paneer Butter Masala"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category *
                </label>
                <select
                  value={form.categoryId}
                  onChange={(e) => updateField("categoryId", e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:border-orange-500"
                >
                  <option value="">Select category</option>
                  {categories
                    .filter((c) => c.isActive || String(c.id) === form.categoryId)
                    .map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price (₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => updateField("price", e.target.value)}
                  placeholder="249"
                  required
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Food Type *
                </label>
                <select
                  value={form.foodType}
                  onChange={(e) => updateField("foodType", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:border-orange-500"
                >
                  <option value="veg">Veg</option>
                  <option value="non-veg">Non-Veg</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Describe the food item..."
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {/* Food Details */}
          <div className="space-y-4 pt-4 border-t border-gray-100">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Food Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Spice Level
                </label>
                <select
                  value={form.spiceLevel}
                  onChange={(e) => updateField("spiceLevel", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:border-orange-500"
                >
                  <option value="none">None</option>
                  <option value="mild">Mild</option>
                  <option value="medium">Medium</option>
                  <option value="spicy">Spicy</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Prep Time (mins)
                </label>
                <input
                  type="number"
                  min="1"
                  max="300"
                  value={form.preparationTime}
                  onChange={(e) =>
                    updateField("preparationTime", e.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kitchen Station
                </label>
                <input
                  type="text"
                  value={form.kitchenStation}
                  onChange={(e) =>
                    updateField("kitchenStation", e.target.value)
                  }
                  placeholder="Main Kitchen"
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ingredients
                </label>
                <input
                  type="text"
                  value={form.ingredients}
                  onChange={(e) => updateField("ingredients", e.target.value)}
                  placeholder="Enter ingredients separated by commas"
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Allergens
                </label>
                <input
                  type="text"
                  value={form.allergens}
                  onChange={(e) => updateField("allergens", e.target.value)}
                  placeholder="Milk, nuts, gluten..."
                  className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-sm font-medium text-gray-700">
                Available for ordering
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={form.isAvailable}
                onClick={() => updateField("isAvailable", !form.isAvailable)}
                className={`w-11 h-6 rounded-full p-1 transition-colors ${
                  form.isAvailable ? "bg-green-600" : "bg-gray-400"
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    form.isAvailable ? "translate-x-5" : ""
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Food Image */}
          <div className="space-y-2 pt-4 border-t border-gray-100">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Food Image
            </h3>

            <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl p-5 cursor-pointer hover:border-orange-500 transition-colors">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Food preview"
                  className="h-40 w-full object-cover rounded-lg mb-3"
                />
              ) : (
                <Upload className="text-gray-400 mb-2" size={24} />
              )}

              <span className="text-sm font-medium text-orange-600">
                {previewUrl ? "Change Food Image" : "Upload Food Image"}
              </span>
              <span className="text-xs text-gray-500 mt-1">
                JPG, PNG, WEBP · Max 5 MB
              </span>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Customizations */}
          <div className="space-y-3 pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                  Customizations
                </h3>
                <p className="text-xs text-gray-400">
                  Size, spice preference and other options
                </p>
              </div>

              <button
                type="button"
                onClick={addCustomizationGroup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-200 bg-orange-50 text-orange-600 text-xs font-medium hover:bg-orange-100"
              >
                <Plus size={14} />
                Add Group
              </button>
            </div>

            {form.customizations.map((group, groupIndex) => (
              <div
                key={group.id || groupIndex}
                className="rounded-xl border border-gray-200 p-4 space-y-3 bg-gray-50/50"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={group.name}
                    onChange={(e) =>
                      updateCustomizationGroup(groupIndex, {
                        name: e.target.value,
                      })
                    }
                    placeholder="Group name (e.g. Choose Size)"
                    className="flex-1 min-w-[180px] rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:border-orange-500"
                  />

                  <label className="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(group.required)}
                      onChange={(e) =>
                        updateCustomizationGroup(groupIndex, {
                          required: e.target.checked,
                        })
                      }
                      className="rounded text-orange-600"
                    />
                    Required
                  </label>

                  <button
                    type="button"
                    onClick={() => removeCustomizationGroup(groupIndex)}
                    aria-label="Remove group"
                    className="text-red-500 hover:text-red-700 p-1"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="space-y-2">
                  {group.options.map((opt, optIndex) => (
                    <div
                      key={opt.id || optIndex}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={opt.name}
                        onChange={(e) =>
                          updateCustomizationOption(groupIndex, optIndex, {
                            name: e.target.value,
                          })
                        }
                        placeholder="Option (e.g. Regular)"
                        className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:border-orange-500"
                      />

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={opt.extraPrice}
                        onChange={(e) =>
                          updateCustomizationOption(groupIndex, optIndex, {
                            extraPrice: e.target.value,
                          })
                        }
                        placeholder="Extra ₹"
                        className="w-28 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:border-orange-500"
                      />

                      {group.options.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            removeCustomizationOption(groupIndex, optIndex)
                          }
                          aria-label="Remove option"
                          className="text-gray-400 hover:text-red-600 p-1"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => addCustomizationOption(groupIndex)}
                    className="text-xs font-medium text-orange-600 hover:text-orange-700"
                  >
                    + Add Option
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add-ons */}
          <div className="space-y-3 pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                  Add-ons
                </h3>
                <p className="text-xs text-gray-400">
                  Extra cheese, sauce, toppings, etc.
                </p>
              </div>

              <button
                type="button"
                onClick={addExtraItem}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-200 bg-orange-50 text-orange-600 text-xs font-medium hover:bg-orange-100"
              >
                <Plus size={14} />
                Add Extra
              </button>
            </div>

            {form.addOns.map((addOn, index) => (
              <div
                key={addOn.id || index}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 p-3 bg-gray-50/50"
              >
                <input
                  type="text"
                  value={addOn.name}
                  onChange={(e) =>
                    updateExtraItem(index, { name: e.target.value })
                  }
                  placeholder="Add-on name (e.g. Extra Cheese)"
                  className="flex-1 min-w-[160px] rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:border-orange-500"
                />

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={addOn.price}
                  onChange={(e) =>
                    updateExtraItem(index, { price: e.target.value })
                  }
                  placeholder="Price ₹"
                  className="w-28 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm focus:outline-none focus:border-orange-500"
                />

                <label className="inline-flex items-center gap-1.5 text-xs text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(addOn.isAvailable)}
                    onChange={(e) =>
                      updateExtraItem(index, { isAvailable: e.target.checked })
                    }
                    className="rounded text-orange-600"
                  />
                  Available
                </label>

                <button
                  type="button"
                  onClick={() => removeExtraItem(index)}
                  aria-label="Remove add-on"
                  className="text-red-500 hover:text-red-700 p-1"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium disabled:opacity-50"
            >
              {isLoading ? "Saving..." : "Save Food Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default MenuItemForm;
