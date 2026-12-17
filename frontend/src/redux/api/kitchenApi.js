import { baseApi } from "./baseApi";

export const kitchenApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getKitchenOrders: builder.query({
      query: (params) => ({
        url: "/kitchen/orders",
        params,
      }),
      providesTags: ["Kitchen"],
    }),

    getKitchenOrderById: builder.query({
      query: (id) => `/kitchen/orders/${id}`,
      providesTags: ["Kitchen"],
    }),

    getKitchenStats: builder.query({
      query: (params) => ({
        url: "/kitchen/stats",
        params,
      }),
      providesTags: ["Kitchen"],
    }),

    startCooking: builder.mutation({
      query: (itemId) => ({
        url: `/kitchen/items/${itemId}/start`,
        method: "PATCH",
      }),
      invalidatesTags: ["Kitchen", "Order"],
    }),

    markItemReady: builder.mutation({
      query: (itemId) => ({
        url: `/kitchen/items/${itemId}/ready`,
        method: "PATCH",
      }),
      invalidatesTags: ["Kitchen", "Order"],
    }),

    updateItemPriority: builder.mutation({
      query: ({ itemId, priority }) => ({
        url: `/kitchen/items/${itemId}/priority`,
        method: "PATCH",
        body: { priority },
      }),
      invalidatesTags: ["Kitchen", "Order"],
    }),
  }),
});

export const {
  useGetKitchenOrdersQuery,
  useGetKitchenOrderByIdQuery,
  useGetKitchenStatsQuery,
  useStartCookingMutation,
  useMarkItemReadyMutation,
  useUpdateItemPriorityMutation,
} = kitchenApi;
