import {
  createApi,
  fetchBaseQuery,
} from "@reduxjs/toolkit/query/react";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL,
  credentials: "include",
});

const EXCLUDED_REFRESH_ENDPOINTS = [
  "/auth/login",
  "/auth/logout",
  "/auth/refresh",
];

let refreshPromise = null;

const getRequestUrl = (args) =>
  typeof args === "string" ? args : args?.url || "";

const baseQueryWithReauth = async (args, api, extraOptions) => {
  if (extraOptions?.guestOrStaffAuth) {
    const guestToken = api.getState().session?.guestToken;
    if (guestToken) {
      const request = typeof args === "string" ? { url: args } : args;
      const headers = new Headers(request.headers);
      headers.set("Authorization", `Bearer ${guestToken}`);
      return rawBaseQuery({ ...request, headers }, api, extraOptions);
    }
  }

  if (extraOptions?.guestAuth) {
    const guestToken = api.getState().session?.guestToken;
    const request = typeof args === "string" ? { url: args } : args;
    const headers = new Headers(request.headers);

    if (guestToken) {
      headers.set("Authorization", `Bearer ${guestToken}`);
    }

    return rawBaseQuery(
      {
        ...request,
        headers,
      },
      api,
      extraOptions
    );
  }

  let result = await rawBaseQuery(args, api, extraOptions);

  const url = getRequestUrl(args);
  const isExcluded = EXCLUDED_REFRESH_ENDPOINTS.some((endpoint) =>
    url.includes(endpoint)
  );

  const isSkippedByOption = Boolean(extraOptions?.skipStaffRefresh);

  if (
    result.error &&
    result.error.status === 401 &&
    !isExcluded &&
    !isSkippedByOption
  ) {
    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          return await rawBaseQuery(
            { url: "/auth/refresh", method: "POST" },
            api,
            extraOptions
          );
        } finally {
          refreshPromise = null;
        }
      })();
    }

    const refreshResult = await refreshPromise;

    if (!refreshResult.error) {
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "Auth",
    "Staff",
    "Category",
    "Menu",
    "Table",
    "Session",
    "Order",
    "Kitchen",
    "WaiterRequest",
    "Bill",
  ],
  endpoints: () => ({}),
});
