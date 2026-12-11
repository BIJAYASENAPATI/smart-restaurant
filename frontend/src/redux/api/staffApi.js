import { baseApi } from "./baseApi";

export const staffApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createStaff: builder.mutation({
      query: (data) => ({
        url: "/staff",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Staff"],
    }),

    getAllStaff: builder.query({
      query: () => "/staff",
      providesTags: ["Staff"],
    }),

    updateStaff: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `/staff/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["Staff"],
    }),
  }),
});

export const {
  useCreateStaffMutation,
  useGetAllStaffQuery,
  useUpdateStaffMutation,
} = staffApi;
