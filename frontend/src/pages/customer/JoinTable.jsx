import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { UtensilsCrossed, Users, ArrowRight } from "lucide-react";
import {
  useGetTableByTokenQuery,
  useJoinSessionMutation,
} from "../../redux/api/sessionApi";
import { setSession } from "../../redux/slices/sessionSlice";
import { clearCart } from "../../redux/slices/cartSlice";

function JoinTable() {
  const { qrToken } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const { data, isLoading, isError } = useGetTableByTokenQuery(qrToken);
  const [joinSession, { isLoading: isJoining }] = useJoinSessionMutation();

  const table = data?.table;

  const handleJoin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const result = await joinSession({
        qrToken,
        name: name.trim(),
      }).unwrap();

      sessionStorage.setItem("guestToken", result.guestToken);
      sessionStorage.setItem("sessionId", String(result.sessionId));
      sessionStorage.setItem("guestId", String(result.guestId));
      sessionStorage.setItem("guestName", result.guestName);
      sessionStorage.setItem("tableNumber", String(result.tableNumber));

      dispatch(clearCart());
      dispatch(
        setSession({
          guestToken: result.guestToken,
          sessionId: String(result.sessionId),
          guestId: String(result.guestId),
          guestName: result.guestName,
          tableNumber: String(result.tableNumber),
        })
      );

      navigate("/menu", {
        replace: true,
      });
    } catch (err) {
      setError(err?.data?.message || "Failed to join dining session");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-orange-50 flex items-center justify-center p-4 text-gray-600">
        Loading table information...
      </div>
    );
  }

  if (isError || !table) {
    return (
      <div className="min-h-screen bg-orange-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-6 max-w-sm w-full text-center space-y-2">
          <p className="text-lg font-bold text-red-600">
            Invalid restaurant QR code
          </p>
          <p className="text-sm text-gray-500">
            Please scan a valid table QR code or ask a staff member for help.
          </p>
        </div>
      </div>
    );
  }

  const unavailable = ["reserved", "maintenance"].includes(table.status);
  const paddedNumber = String(table.tableNumber).padStart(2, "0");

  return (
    <div className="min-h-screen bg-orange-50 flex items-center justify-center p-4">
      <form
        onSubmit={handleJoin}
        className="w-full max-w-sm bg-white rounded-3xl shadow-xl overflow-hidden border border-orange-100"
      >
        <div className="bg-gradient-to-b from-orange-50 to-white px-6 pt-8 pb-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-orange-600 text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-orange-600/20">
            <UtensilsCrossed size={26} />
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            Smart Restaurant
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Welcome to your dining experience
          </p>
        </div>

        <div className="px-6 pb-7 space-y-5">
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 text-center space-y-1">
            <p className="text-xs font-medium text-gray-500">
              You are dining at
            </p>
            <h2 className="text-3xl font-extrabold text-orange-600">
              Table {paddedNumber}
            </h2>
            <p className="inline-flex items-center gap-1.5 text-xs text-gray-600 pt-1">
              <Users size={14} />
              {table.capacity} seats
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-gray-900">
              Join your table
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Enter your name to start your dining session.
            </p>
          </div>

          <div>
            <label
              htmlFor="guest-name"
              className="block text-xs font-semibold text-gray-700 mb-1.5"
            >
              Your Name
            </label>
            <input
              id="guest-name"
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={100}
              className="w-full border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          {unavailable && (
            <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-2.5">
              This table is currently unavailable ({table.status}).
            </p>
          )}

          {error && (
            <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg p-2.5">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isJoining || unavailable || name.trim().length < 2}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl py-3 flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
          >
            <span>{isJoining ? "Joining..." : "Join Table"}</span>
            {!isJoining && <ArrowRight size={16} />}
          </button>

          <p className="text-center text-gray-500 text-xs">
            No registration required
          </p>
        </div>
      </form>
    </div>
  );
}

export default JoinTable;
