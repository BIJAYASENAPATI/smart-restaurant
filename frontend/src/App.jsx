import { UtensilsCrossed } from "lucide-react";
import { useGetHealthQuery } from "./redux/api/baseApi";

function App() {
  const { data, isLoading, isError } = useGetHealthQuery();

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="text-center p-6">

        <UtensilsCrossed
          size={60}
          className="text-orange-500 mx-auto mb-5"
        />

        <h1 className="text-4xl font-bold text-white">
          Smart Restaurant
        </h1>

        <p className="text-gray-400 mt-3">
          Restaurant Management System
        </p>

        <p className="text-green-400 mt-6">
          Frontend Setup Successful
        </p>

        {isLoading && (
          <p className="text-yellow-400 mt-2">
            Connecting to backend...
          </p>
        )}

        {isError && (
          <p className="text-red-400 mt-2">
            Backend Connection Failed
          </p>
        )}

        {data?.success && (
          <p className="text-green-400 mt-2">
            Backend Connected Successfully
          </p>
        )}

      </div>
    </div>
  );
}

export default App;
