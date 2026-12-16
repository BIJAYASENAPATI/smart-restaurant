import { useEffect, useState } from "react";
import { Upload, X } from "lucide-react";
import {
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
} from "../../redux/api/categoryApi";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function CategoryForm({ isOpen, category, onClose }) {
  const isEditing = Boolean(category?.id);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");

  const [createCategory, { isLoading: isCreating }] =
    useCreateCategoryMutation();
  const [updateCategory, { isLoading: isUpdating }] =
    useUpdateCategoryMutation();

  const isLoading = isCreating || isUpdating;

  useEffect(() => {
    if (!isOpen) return;

    setName(category?.name || "");
    setDescription(category?.description || "");
    setIsActive(category?.isActive ?? true);
    setImageFile(null);
    setPreviewUrl(category?.image || "");
    setError("");
  }, [isOpen, category]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!isOpen) return null;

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setError("Category name must be at least 2 characters");
      return;
    }

    const formData = new FormData();
    formData.append("name", trimmedName);
    formData.append("description", description.trim());

    if (isEditing) {
      formData.append("isActive", String(isActive));
    }

    if (imageFile) {
      formData.append("image", imageFile);
    }

    try {
      if (isEditing) {
        await updateCategory({
          id: category.id,
          formData,
        }).unwrap();
      } else {
        await createCategory(formData).unwrap();
      }

      onClose();
    } catch (err) {
      setError(
        err?.data?.message ||
          `Failed to ${isEditing ? "update" : "create"} category`
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">
            {isEditing ? "Edit Category" : "Add New Category"}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-600">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="category-name"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Category Name *
            </label>
            <input
              id="category-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter category name"
              required
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label
              htmlFor="category-description"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Description
            </label>
            <textarea
              id="category-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter category description"
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category Image
            </label>

            <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl p-5 cursor-pointer hover:border-orange-500 transition-colors">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Category preview"
                  className="h-32 w-full object-cover rounded-lg mb-3"
                />
              ) : (
                <Upload className="text-gray-400 mb-2" size={24} />
              )}

              <span className="text-sm font-medium text-orange-600">
                {previewUrl ? "Change image" : "Click to upload image"}
              </span>
              <span className="text-xs text-gray-500 mt-1">
                JPG, PNG or WEBP — Maximum 5 MB
              </span>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="hidden"
              />
            </label>
          </div>

          {isEditing && (
            <div className="flex items-center justify-between pt-2">
              <span className="text-sm font-medium text-gray-700">
                Active Status
              </span>

              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((prev) => !prev)}
                className={`w-11 h-6 rounded-full p-1 transition-colors ${
                  isActive ? "bg-green-600" : "bg-gray-400"
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    isActive ? "translate-x-5" : ""
                  }`}
                />
              </button>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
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
              className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium disabled:opacity-50"
            >
              {isLoading
                ? "Saving..."
                : isEditing
                ? "Save Changes"
                : "Create Category"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CategoryForm;
