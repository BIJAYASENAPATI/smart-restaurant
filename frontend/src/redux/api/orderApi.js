import { baseApi } from "./baseApi";

export const orderApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createOrder: builder.mutation({
      query: ({ idempotencyKey, ...data }) => ({
        url: "/orders",
        method: "POST",
        body: data,
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      }),
      extraOptions: {
        guestAuth: true,
        skipStaffRefresh: true,
      },
      invalidatesTags: ["Order", "Kitchen"],
    }),

    getSessionOrders: builder.query({
      query: (sessionId) => `/orders/session/${sessionId}`,
      extraOptions: {
        guestAuth: true,
        skipStaffRefresh: true,
      },
      providesTags: ["Order"],
    }),

    getGuestOrderById: builder.query({
      query: (id) => `/orders/customer/${id}`,
      extraOptions: {
        guestAuth: true,
        skipStaffRefresh: true,
      },
      providesTags: ["Order"],
    }),

    getAllOrders: builder.query({
      query: (params) => ({
        url: "/orders",
        params,
      }),
      providesTags: ["Order"],
    }),

    getOrderById: builder.query({
      query: (id) => `/orders/${id}`,
      providesTags: ["Order"],
    }),

    updateOrderStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/orders/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Order", "Kitchen"],
    }),

    updateItemStatus: builder.mutation({
      query: ({ orderId, itemId, status }) => ({
        url: `/orders/${orderId}/items/${itemId}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Order", "Kitchen"],
    }),

    cancelOrder: builder.mutation({
      query: ({ id, reason }) => ({
        url: `/orders/${id}/cancel`,
        method: "PATCH",
        body: { reason },
      }),
      invalidatesTags: ["Order", "Kitchen"],
    }),
  }),
});

export const {
  useCreateOrderMutation,
  useGetSessionOrdersQuery,
  useGetGuestOrderByIdQuery,
  useGetAllOrdersQuery,
  useGetOrderByIdQuery,
  useUpdateOrderStatusMutation,
  useUpdateItemStatusMutation,
  useCancelOrderMutation,
} = orderApi;
