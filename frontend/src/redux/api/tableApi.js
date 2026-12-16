import { baseApi } from "./baseApi";

export const tableApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createTable: builder.mutation({
      query: (data) => ({
        url: "/tables",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Table"],
    }),

    getAllTables: builder.query({
      query: () => "/tables",
      providesTags: ["Table"],
    }),

    updateTable: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/tables/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Table"],
    }),

    deleteTable: builder.mutation({
      query: (id) => ({
        url: `/tables/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Table"],
    }),

    getTableQR: builder.query({
      query: (id) => `/tables/${id}/qr`,
      providesTags: ["Table"],
    }),
  }),
});

export const {
  useCreateTableMutation,
  useGetAllTablesQuery,
  useUpdateTableMutation,
  useDeleteTableMutation,
  useLazyGetTableQRQuery,
} = tableApi;
