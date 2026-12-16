import { useEffect, useState } from "react";
import { QrCode, X } from "lucide-react";
import {
  useCreateTableMutation,
  useUpdateTableMutation,
} from "../../redux/api/tableApi";

function TableForm({ isOpen, table, onClose }) {
  const isEditing = Boolean(table?.id);

  const [tableNumber, setTableNumber] = useState("");
  const [capacity, setCapacity] = useState("4");
  const [status, setStatus] = useState("available");
  const [error, setError] = useState("");

  const [createTable, { isLoading: isCreating }] =
    useCreateTableMutation();
  const [updateTable, { isLoading: isUpdating }] =
    useUpdateTableMutation();

  const isLoading = isCreating || isUpdating;

  useEffect(() => {
    if (!isOpen) return;

    setTableNumber(table?.tableNumber ? String(table.tableNumber) : "");
    setCapacity(table?.capacity ? String(table.capacity) : "4");
    setStatus(table?.status || "available");
    setError("");
  }, [isOpen, table]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const num = Number(tableNumber);
    const cap = Number(capacity);

    if (!Number.isInteger(num) || num < 1) {
      setError("Please enter a valid positive table number");
      return;
    }

    if (!Number.isInteger(cap) || cap < 1 || cap > 50) {
      setError("Capacity must be between 1 and 50 seats");
      return;
    }

    const payload = {
      tableNumber: num,
      capacity: cap,
    };

    if (isEditing && table?.status !== "occupied") {
      payload.status = status;
    }

    try {
      if (isEditing) {
        await updateTable({
          id: table.id,
          ...payload,
        }).unwrap();
      } else {
        await createTable(payload).unwrap();
      }

      onClose();
    } catch (err) {
      setError(err?.data?.message || "Failed to save table");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">
            {isEditing ? "Edit Table" : "Add New Table"}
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
              htmlFor="table-number"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Table Number *
            </label>
            <input
              id="table-number"
              type="number"
              min="1"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="Enter table number (e.g. 7)"
              required
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label
              htmlFor="table-capacity"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Seating Capacity *
            </label>
            <input
              id="table-capacity"
              type="number"
              min="1"
              max="50"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="Select number of seats"
              required
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          {isEditing && table?.status !== "occupied" && (
            <div>
              <label
                htmlFor="table-status"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Table Status
              </label>
              <select
                id="table-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:border-orange-500"
              >
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
          )}

          {!isEditing && (
            <div className="flex items-start gap-3 rounded-xl bg-orange-50 border border-orange-100 p-3.5">
              <QrCode size={20} className="text-orange-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  Automatic QR Generation
                </p>
                <p className="text-xs text-gray-600 mt-0.5">
                  A unique QR code will be generated for this table.
                </p>
              </div>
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
                : "Create Table"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TableForm;
