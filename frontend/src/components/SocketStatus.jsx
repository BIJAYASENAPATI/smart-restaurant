import { useSocket } from "../socket/SocketProvider";

function SocketStatus({ className = "" }) {
  const socketState = useSocket();

  if (!socketState) return null;

  const { connected, connectionError } = socketState;

  return (
    <div
      className={`inline-flex items-center gap-2 ${className}`}
      title={connectionError || (connected ? "Real-time updates active" : "Reconnecting...")}
    >
      <span
        className={`h-2.5 w-2.5 rounded-full ${
          connected ? "bg-green-500" : "bg-red-500"
        }`}
      />
      <span className="text-sm font-medium">
        {connected
          ? "Live"
          : connectionError
            ? "Connection unavailable"
            : "Reconnecting..."}
      </span>
    </div>
  );
}

export default SocketStatus;
