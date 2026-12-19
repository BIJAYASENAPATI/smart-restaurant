import { baseApi } from "./baseApi";

export const billApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    generateBill: builder.mutation({
      query: (data) => ({
        url: "/bills/generate",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Bill", "Session", "Table"],
    }),

    getAllBills: builder.query({
      query: (status = "all") => ({
        url: "/bills",
        params: status && status !== "all" ? { status } : undefined,
      }),
      providesTags: ["Bill"],
    }),

    getBillById: builder.query({
      query: (id) => `/bills/${id}`,
      extraOptions: {
        guestOrStaffAuth: true,
      },
      providesTags: ["Bill"],
    }),

    getBillBySession: builder.query({
      query: (sessionId) => `/bills/session/${sessionId}`,
      extraOptions: {
        guestOrStaffAuth: true,
      },
      providesTags: ["Bill"],
    }),

    splitBill: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/bills/${id}/split`,
        method: "POST",
        body: data,
      }),
      extraOptions: {
        guestOrStaffAuth: true,
      },
      invalidatesTags: ["Bill"],
    }),
  }),
});

export const {
  useGenerateBillMutation,
  useGetAllBillsQuery,
  useGetBillByIdQuery,
  useGetBillBySessionQuery,
  useSplitBillMutation,
} = billApi;
