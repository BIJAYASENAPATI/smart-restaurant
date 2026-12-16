import { useMemo, useState } from "react";
import {
  Layers,
  Plus,
  Search,
  Pencil,
  Trash2,
  ImageOff,
} from "lucide-react";
import {
  useGetAllCategoriesQuery,
  useDeleteCategoryMutation,
} from "../../redux/api/categoryApi";
import CategoryForm from "../../components/admin/CategoryForm";
import DeleteModal from "../../components/admin/DeleteModal";

function Categories() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const { data, isLoading, isError, refetch } =
    useGetAllCategoriesQuery();
  const [deleteCategory, { isLoading: isDeleting }] =
    useDeleteCategoryMutation();

  const categories = data?.categories || [];

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return categories;
    return categories.filter((cat) =>
      cat.name.toLowerCase().includes(query)
    );
  }, [categories, search]);

  const handleAdd = () => {
    setSelectedCategory(null);
    setShowForm(true);
  };

  const handleEdit = (category) => {
    setSelectedCategory(category);
    setShowForm(true);
  };

  const handleDeleteClick = (category) => {
    setSelectedCategory(category);
    setDeleteError("");
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedCategory) return;
    setDeleteError("");

    try {
      await deleteCategory(selectedCategory.id).unwrap();
      setShowDeleteModal(false);
      setSelectedCategory(null);
    } catch (err) {
      setDeleteError(
        err?.data?.message || "Failed to delete category"
      );
    }
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedCategory(null);
    setDeleteError("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Categories
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Organize your restaurant menu
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
        >
          <Plus size={18} />
          Add Category
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
        <div className="relative max-w-md">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories by name..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
          />
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-gray-500">
          Loading categories...
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-red-600 font-medium">
            Failed to load categories.
          </p>
          <button
            type="button"
            onClick={refetch}
            className="px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-medium hover:bg-orange-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty */}
      {!isLoading && !isError && filteredCategories.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center space-y-2">
          <Layers className="mx-auto text-gray-400" size={32} />
          <p className="text-gray-700 font-medium">
            {search ? "No matching categories found" : "No categories yet"}
          </p>
          <p className="text-sm text-gray-500">
            {search
              ? "Try a different search term."
              : "Click Add Category to create your first menu category."}
          </p>
        </div>
      )}

      {/* Categories Grid */}
      {!isLoading && !isError && filteredCategories.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredCategories.map((category) => (
            <div
              key={category.id}
              className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm flex flex-col"
            >
              {category.image ? (
                <img
                  src={category.image}
                  alt={category.name}
                  loading="lazy"
                  className="w-full h-40 object-cover"
                />
              ) : (
                <div className="h-40 bg-gray-100 flex items-center justify-center">
                  <ImageOff className="text-gray-400" />
                </div>
              )}

              <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold text-gray-900">
                      {category.name}
                    </h2>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 ${
                        category.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {category.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                    {category.description || "No description provided."}
                  </p>
                </div>

                <div className="flex gap-2 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => handleEdit(category)}
                    className="flex-1 flex items-center justify-center gap-2 border border-gray-300 hover:bg-gray-50 rounded-lg p-2 text-sm font-medium"
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteClick(category)}
                    className="flex-1 flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg p-2 text-sm font-medium"
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <CategoryForm
        isOpen={showForm}
        category={selectedCategory}
        onClose={() => {
          setShowForm(false);
          setSelectedCategory(null);
        }}
      />

      <DeleteModal
        isOpen={showDeleteModal}
        title="Permanently Delete?"
        itemName={selectedCategory?.name}
        description="This action cannot be undone. Categories containing food items cannot be deleted."
        cancelLabel="Keep Category"
        error={deleteError}
        onConfirm={confirmDelete}
        onClose={closeDeleteModal}
        isLoading={isDeleting}
      />
    </div>
  );
}

export default Categories;
