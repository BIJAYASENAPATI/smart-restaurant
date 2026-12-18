import { baseApi } from "./baseApi";

export const waiterRequestApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createWaiterRequest: builder.mutation({
      query: (data) => ({
        url: "/waiter-requests",
        method: "POST",
        body: data,
      }),
      extraOptions: {
        guestAuth: true,
        skipStaffRefresh: true,
      },
      invalidatesTags: ["WaiterRequest"],
    }),

    getAllWaiterRequests: builder.query({
      query: (status = "all") => ({
        url: "/waiter-requests",
        params: { status },
      }),
      providesTags: ["WaiterRequest"],
    }),

    getMyWaiterRequests: builder.query({
      query: () => "/waiter-requests/my",
      extraOptions: {
        guestAuth: true,
        skipStaffRefresh: true,
      },
      providesTags: ["WaiterRequest"],
    }),

    acceptWaiterRequest: builder.mutation({
      query: (id) => ({
        url: `/waiter-requests/${id}/accept`,
        method: "PATCH",
      }),
      invalidatesTags: ["WaiterRequest"],
    }),

    resolveWaiterRequest: builder.mutation({
      query: (id) => ({
        url: `/waiter-requests/${id}/resolve`,
        method: "PATCH",
      }),
      invalidatesTags: ["WaiterRequest"],
    }),
  }),
});

export const {
  useCreateWaiterRequestMutation,
  useGetAllWaiterRequestsQuery,
  useGetMyWaiterRequestsQuery,
  useAcceptWaiterRequestMutation,
  useResolveWaiterRequestMutation,
} = waiterRequestApi;
