import { CheckCircle2 } from "lucide-react";

function SessionEnded() {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center shadow-xl space-y-5">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center text-green-400">
            <CheckCircle2 size={26} />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-white">
            Thank you for dining!
          </h1>
          <p className="text-sm text-slate-400 font-medium">
            DineSync Restaurant
          </p>
          <p className="text-sm text-slate-300 pt-1">
            Your dining session has ended. We hope you enjoyed your meal.
          </p>
        </div>

        <div className="border-t border-slate-800 pt-4">
          <p className="text-xs font-medium text-orange-400">
            Scan a table QR code to start a new session.
          </p>
        </div>
      </div>
    </div>
  );
}

export default SessionEnded;
