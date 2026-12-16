import { useMemo, useState } from "react";
import { Armchair, Plus } from "lucide-react";
import {
  useGetAllTablesQuery,
  useDeleteTableMutation,
  useLazyGetTableQRQuery,
} from "../../redux/api/tableApi";
import { useCloseSessionMutation } from "../../redux/api/sessionApi";
import TableCard from "../../components/admin/TableCard";
import TableForm from "../../components/admin/TableForm";
import QRCodeModal from "../../components/admin/QRCodeModal";
import DeleteModal from "../../components/admin/DeleteModal";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "available", label: "Available" },
  { key: "occupied", label: "Occupied" },
  { key: "reserved", label: "Reserved" },
  { key: "maintenance", label: "Maintenance" },
];

function LiveTables() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedTable, setSelectedTable] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrData, setQrData] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [actionError, setActionError] = useState("");

  const { data, isLoading, isError, refetch } = useGetAllTablesQuery(
    undefined,
    {
      pollingInterval: 10000,
      refetchOnFocus: true,
    }
  );

  const [deleteTable, { isLoading: isDeleting }] =
    useDeleteTableMutation();
  const [getTableQR] = useLazyGetTableQRQuery();
  const [closeSession, { isLoading: isClosing }] =
    useCloseSessionMutation();

  const tables = data?.tables || [];

  const totalTables = tables.length;
  const availableTables = tables.filter(
    (table) => table.status === "available"
  ).length;
  const occupiedTables = tables.filter(
    (table) => table.status === "occupied"
  ).length;
  const reservedTables = tables.filter(
    (table) => table.status === "reserved"
  ).length;

  const filteredTables = useMemo(() => {
    if (statusFilter === "all") return tables;
    return tables.filter((table) => table.status === statusFilter);
  }, [tables, statusFilter]);

  const handleAdd = () => {
    setSelectedTable(null);
    setShowForm(true);
  };

  const handleEdit = (table) => {
    setSelectedTable(table);
    setShowForm(true);
  };

  const handleViewQR = async (table) => {
    setActionError("");
    try {
      const result = await getTableQR(table.id).unwrap();
      setQrData(result);
      setShowQRModal(true);
    } catch (err) {
      setActionError(err?.data?.message || "Failed to generate QR code");
    }
  };

  const handleDelete = (table) => {
    setSelectedTable(table);
    setDeleteError("");
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!selectedTable) return;
    setDeleteError("");

    try {
      await deleteTable(selectedTable.id).unwrap();
      setShowDeleteModal(false);
      setSelectedTable(null);
    } catch (err) {
      setDeleteError(err?.data?.message || "Failed to delete table");
    }
  };

  const handleCloseSession = async (sessionId) => {
    setActionError("");
    try {
      await closeSession(sessionId).unwrap();
    } catch (err) {
      setActionError(err?.data?.message || "Failed to close dining session");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Live Restaurant Floor
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage restaurant tables, QR codes and dining sessions
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
        >
          <Plus size={18} />
          Add Table
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">Total Tables</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">
            {totalTables}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">Available</p>
          <p className="text-2xl font-bold text-green-600 mt-1">
            {availableTables}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">Occupied</p>
          <p className="text-2xl font-bold text-orange-600 mt-1">
            {occupiedTables}
          </p>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 font-medium">Reserved</p>
          <p className="text-2xl font-bold text-purple-600 mt-1">
            {reservedTables}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={() => setStatusFilter(filter.key)}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === filter.key
                  ? "bg-orange-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-gray-500">
          Showing {filteredTables.length} of {totalTables} tables
        </span>
      </div>

      {actionError && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
          {actionError}
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center text-gray-500">
          Loading restaurant tables...
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="bg-white border border-red-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-red-600 font-medium">
            Failed to load restaurant tables.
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
      {!isLoading && !isError && filteredTables.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center space-y-2">
          <Armchair className="mx-auto text-gray-400" size={32} />
          <p className="text-gray-700 font-medium">No tables found</p>
          <p className="text-sm text-gray-500">
            {statusFilter === "all"
              ? "Click Add Table to create your first restaurant table."
              : "No tables match the selected status filter."}
          </p>
        </div>
      )}

      {/* Table Cards */}
      {!isLoading && !isError && filteredTables.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredTables.map((table) => (
            <TableCard
              key={table.id}
              table={table}
              onEdit={handleEdit}
              onViewQR={handleViewQR}
              onDelete={handleDelete}
              onCloseSession={handleCloseSession}
              isClosing={isClosing}
            />
          ))}
        </div>
      )}

      <TableForm
        isOpen={showForm}
        table={selectedTable}
        onClose={() => {
          setShowForm(false);
          setSelectedTable(null);
        }}
      />

      <QRCodeModal
        isOpen={showQRModal}
        qrData={qrData}
        onClose={() => {
          setShowQRModal(false);
          setQrData(null);
        }}
      />

      <DeleteModal
        isOpen={showDeleteModal}
        title="Delete Table?"
        itemName={
          selectedTable
            ? `Table ${String(selectedTable.tableNumber).padStart(2, "0")}`
            : ""
        }
        description="Tables with past dining sessions cannot be deleted. Set status to maintenance instead."
        cancelLabel="Keep Table"
        error={deleteError}
        onConfirm={confirmDelete}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedTable(null);
          setDeleteError("");
        }}
        isLoading={isDeleting}
      />
    </div>
  );
}

export default LiveTables;
