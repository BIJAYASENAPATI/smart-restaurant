import { CheckCircle2, Users, UtensilsCrossed } from "lucide-react";
import { useGetSessionQuery } from "../../redux/api/sessionApi";

function CustomerMenu() {
  const guestToken = sessionStorage.getItem("guestToken");
  const sessionId = sessionStorage.getItem("sessionId");
  const guestName = sessionStorage.getItem("guestName");

  const { data, isLoading, isError } = useGetSessionQuery(
    {
      id: sessionId,
      guestToken,
    },
    {
      skip: !guestToken || !sessionId,
      pollingInterval: 10000,
    }
  );

  if (!guestToken || !sessionId) {
    return (
      <div className="min-h-screen bg-orange-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-orange-100 shadow-md p-6 max-w-sm w-full text-center space-y-2">
          <UtensilsCrossed className="mx-auto text-orange-600" size={28} />
          <p className="font-semibold text-gray-900">
            Please scan your restaurant table QR code.
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-orange-50 flex items-center justify-center p-4 text-gray-600">
        Loading your dining session...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen bg-orange-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-red-200 shadow-md p-6 max-w-sm w-full text-center space-y-2">
          <p className="font-semibold text-red-600">
            Unable to access your dining session.
          </p>
          <p className="text-sm text-gray-500">
            Please scan your table QR code again or contact staff.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-orange-50 p-4 sm:p-6">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="bg-white rounded-2xl border border-orange-100 shadow-sm p-6 space-y-2">
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome, {guestName}!
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
            <span className="font-medium text-orange-600">
              Table {String(data?.session?.table?.tableNumber || "").padStart(2, "0")}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Users size={15} />
              Guests joined: {data?.guestCount}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 text-sm font-medium text-green-600 pt-1">
            <CheckCircle2 size={16} />
            <span>Dining session active</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-xl font-semibold text-gray-900">
            Restaurant Menu
          </h2>

          <p className="text-sm text-gray-500 mt-2">
            Digital menu and cart coming in Phase 06.
          </p>
        </div>
      </div>
    </div>
  );
}

export default CustomerMenu;
