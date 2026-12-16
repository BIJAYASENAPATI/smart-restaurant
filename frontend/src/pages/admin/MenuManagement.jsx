import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  UtensilsCrossed,
  RotateCcw,
} from "lucide-react";
import {
  useGetAllMenuItemsQuery,
  useDeleteMenuItemMutation,
  useUpdateAvailabilityMutation,
} from "../../redux/api/menuApi";
import { useGetAllCategoriesQuery } from "../../redux/api/categoryApi";
import MenuItemCard from "../../components/admin/MenuItemCard";
import MenuItemForm from "../../components/admin/MenuItemForm";
import DeleteModal from "../../components/admin/DeleteModal";

function MenuManagement() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [foodType, setFoodType] = useState("");
  const [availability, setAvailability] = useState("");
  const [page, setPage] = useState(1);

  const [selectedItem, setSelectedItem] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, refetch } = useGetAllMenuItemsQuery({
    search: search || undefined,
    categoryId: categoryId || undefined,
    foodType: foodType || undefined,
    isAvailable: availability || undefined,
    page,
    limit: 12,
  });

  const { data: categoryData } = useGetAllCategoriesQuery();
  const [deleteMenuItem, { isLoading: isDeleting }] =
    useDeleteMenuItemMutation();
  const [updateAvailability, { isLoading: isUpdatingAvailability }] =
    useUpdateAvailabilityMutation();

  const menuItems = data?.menuItems || [];
  const totalItems = data?.totalItems ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const categories = categoryData?.categories || [];

  const availableCount = menuItems.filter((item) => item.isAvailable).length;
  const unavailableCount = menuItems.filter((item) => !item.isAvailable).length;

  const handleCategoryChange = (value) => {
    setCategoryId(value);
    setPage(1);
  };

  const handleFoodTypeChange = (value) => {
    setFoodType(value);
    setPage(1);
  };

  const handleAvailabilityChange = (value) => {
    setAvailability(value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategoryId("");
    setFoodType("");
    setAvailability("");
    setPage(1);
  };

  const handleAdd = () => {
    setSelectedItem(null);
    setShowForm(true);
  };

  const handleEdit = (item) => {
    setSelectedItem(item);
    setShowForm(true);
  };

  const handleDelete = (item) => {
    setSelectedItem(item);
    setDeleteError("");
    setShowDeleteModal(true);
  };

  const handleAvailability = async (id, isAvailable) => {
    try {
      await updateAvailability({ id, isAvailable }).unwrap();
    } catch (err) {
      console.error("Failed to update availability", err);
    }
  };

  const confirmDelete = async () => {
    if (!selectedItem) return;
    setDeleteError("");

    try {
      await deleteMenuItem(selectedItem.id).unwrap();
      setShowDeleteModal(false);
      setSelectedItem(null);
    } catch (err) {
      setDeleteError(
        err?.data?.message || "Failed to delete food item"
      );
    }
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedItem(null);
    setDeleteError("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Menu Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage food items, pricing and availability
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
        >
          <Plus size={18} />
          Add Food Item
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">Total Items</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {totalItems}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">
            Available (Page)
          </p>
          <p className="text-2xl font-bold text-green-600 mt-1">
            {availableCount}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">
            Unavailable (Page)
          </p>
          <p className="text-2xl font-bold text-gray-600 mt-1">
            {unavailableCount}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">Categories</p>
          <p className="text-2xl font-bold text-orange-600 mt-1">
            {categories.length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search food by name..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => handleCategoryChange(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-orange-500"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={foodType}
            onChange={(e) => handleFoodTypeChange(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-orange-500"
          >
            <option value="">All Food Types</option>
            <option value="veg">Veg</option>
            <option value="non-veg">Non-Veg</option>
          </select>

          <select
            value={availability}
            onChange={(e) => handleAvailabilityChange(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:border-orange-500"
          >
            <option value="">All Availability</option>
            <option value="true">Available</option>
            <option value="false">Unavailable</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
          <span>
            Showing {menuItems.length} of {totalItems} items
          </span>

          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 text-orange-600 hover:text-orange-700 font-medium"
          >
            <RotateCcw size={14} />
            Reset filters
          </button>
        </div>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-gray-500">
          Loading menu items...
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-red-600 font-medium">
            Failed to load menu items.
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
      {!isLoading && !isError && menuItems.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center space-y-2">
          <UtensilsCrossed className="mx-auto text-gray-400" size={32} />
          <p className="text-gray-700 font-medium">No food items found</p>
          <p className="text-sm text-gray-500">
            Try adjusting your filters or click Add Food Item to create one.
          </p>
        </div>
      )}

      {/* Menu Items Grid */}
      {!isLoading && !isError && menuItems.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {menuItems.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onToggle={handleAvailability}
                isUpdating={isUpdatingAvailability}
              />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-1.5 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>

              <span className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-1.5 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      <MenuItemForm
        isOpen={showForm}
        menuItem={selectedItem}
        categories={categories}
        onClose={() => {
          setShowForm(false);
          setSelectedItem(null);
        }}
      />

      <DeleteModal
        isOpen={showDeleteModal}
        title="Permanently Delete?"
        itemName={selectedItem?.name}
        description="This action cannot be undone. The associated food image will also be removed."
        cancelLabel="Keep Food Item"
        error={deleteError}
        onConfirm={confirmDelete}
        onClose={closeDeleteModal}
        isLoading={isDeleting}
      />
    </div>
  );
}

export default MenuManagement;
