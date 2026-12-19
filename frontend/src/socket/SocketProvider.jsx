import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { socket } from "./socket";
import { baseApi } from "../redux/api/baseApi";

const SocketContext = createContext(null);

export function useSocket() {
  return useContext(SocketContext);
}

function SocketProvider({
  children,
  connectionType,
  accessToken,
  identityKey,
}) {
  const dispatch = useDispatch();
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  const refreshAttemptedRef = useRef(false);

  useEffect(() => {
    if (!connectionType || !identityKey) {
      socket.disconnect();
      setConnected(false);
      return;
    }

    refreshAttemptedRef.current = false;

    const handleConnect = () => {
      refreshAttemptedRef.current = false;
      setConnected(true);
      setConnectionError(null);

      // Recover changes missed while offline.
      dispatch(
        baseApi.util.invalidateTags([
          "Order",
          "Kitchen",
          "Table",
          "Session",
          "WaiterRequest",
          "Bill",
        ])
      );
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleError = async (error) => {
      setConnected(false);
      setConnectionError(error.message);

      if (
        connectionType === "staff" &&
        error.message === "Unauthorized connection" &&
        !refreshAttemptedRef.current
      ) {
        refreshAttemptedRef.current = true;
        try {
          const response = await fetch(
            `${import.meta.env.VITE_API_URL}/auth/refresh`,
            {
              method: "POST",
              credentials: "include",
            }
          );

          if (response.ok) {
            socket.connect();
            return;
          }
        } catch {
          // Network or refresh error handled below
        }

        socket.disconnect();
        dispatch(baseApi.util.invalidateTags(["Auth"]));
      }
    };

    const handleOrderUpdate = () => {
      dispatch(baseApi.util.invalidateTags(["Order", "Kitchen"]));
    };

    const handleTableUpdate = () => {
      dispatch(baseApi.util.invalidateTags(["Table", "Session"]));
    };

    const handleSessionClosed = () => {
      dispatch(baseApi.util.invalidateTags(["Session", "Order"]));
    };

    const handleWaiterRequestUpdate = () => {
      dispatch(baseApi.util.invalidateTags(["WaiterRequest"]));
    };

    const handleBillUpdate = () => {
      dispatch(baseApi.util.invalidateTags(["Bill"]));
    };

    const orderEvents = [
      "order:created",
      "order:confirmed",
      "order:kitchen",
      "order:updated",
      "order:ready",
    ];

    const waiterEvents = [
      "waiter:called",
      "waiter:accepted",
      "waiter:resolved",
      "waiter:cancelled",
    ];

    const billingEvents = ["bill:generated", "bill:split", "bill:updated"];

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleError);

    orderEvents.forEach((event) => {
      socket.on(event, handleOrderUpdate);
    });

    waiterEvents.forEach((event) => {
      socket.on(event, handleWaiterRequestUpdate);
    });

    billingEvents.forEach((event) => {
      socket.on(event, handleBillUpdate);
    });

    socket.on("table:updated", handleTableUpdate);
    socket.on("guest:joined", handleTableUpdate);
    socket.on("session:closed", handleSessionClosed);

    socket.auth = {
      type: connectionType,
      ...(accessToken ? { token: accessToken } : {}),
    };

    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleError);

      orderEvents.forEach((event) => {
        socket.off(event, handleOrderUpdate);
      });

      waiterEvents.forEach((event) => {
        socket.off(event, handleWaiterRequestUpdate);
      });

      billingEvents.forEach((event) => {
        socket.off(event, handleBillUpdate);
      });

      socket.off("table:updated", handleTableUpdate);
      socket.off("guest:joined", handleTableUpdate);
      socket.off("session:closed", handleSessionClosed);

      socket.disconnect();
      socket.auth = {};
    };
  }, [connectionType, accessToken, identityKey, dispatch]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        connectionError,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export default SocketProvider;
