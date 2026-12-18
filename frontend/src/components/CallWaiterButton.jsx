import { useState } from "react";
import { ConciergeBell } from "lucide-react";
import WaiterRequestModal from "./WaiterRequestModal";

function CallWaiterButton({ compact = false, className = "" }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 text-white font-semibold hover:bg-orange-700 transition-colors ${
          compact ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm"
        } ${className}`}
      >
        <ConciergeBell size={compact ? 16 : 20} />
        <span>Call Waiter</span>
      </button>

      {isOpen && <WaiterRequestModal onClose={() => setIsOpen(false)} />}
    </>
  );
}

export default CallWaiterButton;
