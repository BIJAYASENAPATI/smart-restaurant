import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  GlassWater,
  ConciergeBell,
  Utensils,
  Sparkles,
  Receipt,
  MessageCircle,
  X,
  CheckCircle2,
} from "lucide-react";
import { useCreateWaiterRequestMutation } from "../redux/api/waiterRequestApi";

const requestTypes = [
  {
    value: "drinking_water",
    label: "Drinking Water",
    icon: GlassWater,
  },
  {
    value: "call_waiter",
    label: "Call Waiter",
    icon: ConciergeBell,
  },
  {
    value: "extra_plates",
    label: "Extra Plates",
    icon: Utensils,
  },
  {
    value: "cleaning",
    label: "Clean Table",
    icon: Sparkles,
  },
  {
    value: "request_bill",
    label: "Request Bill",
    icon: Receipt,
  },
  {
    value: "other",
    label: "Other Assistance",
    icon: MessageCircle,
  },
];

function WaiterRequestModal({ onClose }) {
  const [requestType, setRequestType] = useState("call_waiter");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const closeButtonRef = useRef(null);
  const previousFocusRef = useRef(document.activeElement);

  const [createRequest, { isLoading }] = useCreateWaiterRequestMutation();

  useEffect(() => {
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus();
      }
    };
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    try {
      await createRequest({
        requestType,
        message,
      }).unwrap();
      setSuccess(true);
    } catch (error) {
      setErrorMessage(error?.data?.message || "Unable to send request");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-title"
        className="w-full max-w-md rounded-t-2xl bg-zinc-900 p-5 text-white sm:rounded-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 id="request-title" className="text-xl font-semibold">
              How can we help you?
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Choose the assistance you need.
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X size={20} />
          </button>
        </div>

        {success ? (
          <div className="space-y-4 text-center py-3">
            <div className="flex justify-center">
              <div className="w-12 h-12 rounded-full bg-green-500/15 text-green-400 flex items-center justify-center">
                <CheckCircle2 size={26} />
              </div>
            </div>

            <p className="text-green-400 font-semibold">
              Request sent successfully!
            </p>

            <p className="text-sm text-zinc-400">
              A waiter will attend to you shortly.
            </p>

            <div className="flex gap-3 pt-2">
              <Link
                to="/my-requests"
                onClick={onClose}
                className="flex-1 rounded-xl border border-zinc-700 p-3 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
              >
                Track Request
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl bg-orange-600 p-3 text-sm font-semibold text-white hover:bg-orange-700"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-3">
              {requestTypes.map((item) => {
                const Icon = item.icon;
                const active = requestType === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setRequestType(item.value)}
                    className={`flex flex-col items-center gap-2 rounded-xl border p-4 transition-colors ${
                      active
                        ? "border-orange-500 bg-orange-500/10 text-orange-400"
                        : "border-zinc-700 bg-zinc-800 text-zinc-200 hover:border-zinc-600"
                    }`}
                  >
                    <Icon size={24} />
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <label className="block mt-4 text-xs font-medium text-zinc-400">
              Additional message {requestType === "other" ? "(required)" : "(optional)"}
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Example: Please bring two glasses of water."
              maxLength={500}
              rows={3}
              required={requestType === "other"}
              className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-800 p-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-orange-500"
            />

            {errorMessage && (
              <p className="mt-2 text-sm text-red-400">{errorMessage}</p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-4 w-full rounded-xl bg-orange-600 hover:bg-orange-700 p-3 font-semibold text-white disabled:opacity-50"
            >
              {isLoading ? "Sending..." : "Send Request"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default WaiterRequestModal;
