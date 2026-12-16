import { useState } from "react";
import { Search, UtensilsCrossed } from "lucide-react";
import {
  useGetCustomerCategoriesQuery,
  useGetCustomerMenuQuery,
} from "../../redux/api/customerMenuApi";
import CategoryFilter from "../../components/customer/CategoryFilter";
import FoodCard from "../../components/customer/FoodCard";
import CustomizationModal from "../../components/customer/CustomizationModal";

function CustomerMenu() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [foodType, setFoodType] = useState("");
  const [customizingItem, setCustomizingItem] = useState(null);

  const { data: categoryData } = useGetCustomerCategoriesQuery();

  const { data, isLoading, isError, refetch } = useGetCustomerMenuQuery({
    ...(search.trim() && { search: search.trim() }),
    ...(categoryId && { categoryId }),
    ...(foodType && { foodType }),
  });

  const categories = categoryData?.categories || [];
  const menuItems = data?.menuItems || [];

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search
          size={18}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search dishes..."
          className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-orange-500 shadow-sm"
        />
      </div>

      {/* Veg / Non-Veg Filter */}
      <div className="flex items-center gap-2">
        {[
          { key: "", label: "All Types" },
          { key: "veg", label: "● Veg" },
          { key: "non-veg", label: "● Non-Veg" },
        ].map((opt) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => setFoodType(opt.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              foodType === opt.key
                ? "bg-gray-900 text-white"
                : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Categories */}
      <CategoryFilter
        categories={categories}
        selectedId={categoryId}
        onSelect={setCategoryId}
      />

      {/* Loading Skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white border border-gray-200 rounded-2xl h-72 animate-pulse"
            />
          ))}
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="bg-white border border-red-200 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-medium text-red-600">
            Failed to load menu items.
          </p>
          <button
            type="button"
            onClick={refetch}
            className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty */}
      {!isLoading && !isError && menuItems.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center space-y-2">
          <UtensilsCrossed className="mx-auto text-gray-400" size={28} />
          <p className="font-semibold text-gray-800">No dishes found</p>
          <p className="text-xs text-gray-500">
            Try clearing your search or selecting a different category.
          </p>
        </div>
      )}

      {/* Menu Grid */}
      {!isLoading && !isError && menuItems.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {menuItems.map((item) => (
            <FoodCard
              key={item.id}
              item={item}
              onCustomize={setCustomizingItem}
            />
          ))}
        </div>
      )}

      <CustomizationModal
        item={customizingItem}
        onClose={() => setCustomizingItem(null)}
      />
    </div>
  );
}

export default CustomerMenu;
