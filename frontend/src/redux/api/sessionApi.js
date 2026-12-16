import { baseApi } from "./baseApi";

export const sessionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTableByToken: builder.query({
      query: (qrToken) => `/tables/scan/${qrToken}`,
      extraOptions: {
        skipStaffRefresh: true,
      },
    }),

    joinSession: builder.mutation({
      query: (data) => ({
        url: "/sessions/join",
        method: "POST",
        body: data,
      }),
      extraOptions: {
        skipStaffRefresh: true,
      },
      invalidatesTags: ["Table", "Session"],
    }),

    getSession: builder.query({
      query: ({ id, guestToken }) => ({
        url: `/sessions/${id}`,
        headers: {
          Authorization: `Bearer ${guestToken}`,
        },
      }),
      extraOptions: {
        skipStaffRefresh: true,
      },
      providesTags: ["Session"],
    }),

    closeSession: builder.mutation({
      query: (id) => ({
        url: `/sessions/${id}/close`,
        method: "PATCH",
      }),
      invalidatesTags: ["Table", "Session"],
    }),
  }),
});

export const {
  useGetTableByTokenQuery,
  useJoinSessionMutation,
  useGetSessionQuery,
  useCloseSessionMutation,
} = sessionApi;
