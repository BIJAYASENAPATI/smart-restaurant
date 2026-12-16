import { baseApi } from "./baseApi";

export const menuApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createMenuItem: builder.mutation({
      query: (formData) => ({
        url: "/menu",
        method: "POST",
        body: formData,
      }),
      invalidatesTags: ["Menu"],
    }),

    getAllMenuItems: builder.query({
      query: (params = {}) => ({
        url: "/menu",
        params,
      }),
      providesTags: ["Menu"],
    }),

    getMenuItemById: builder.query({
      query: (id) => `/menu/${id}`,
      providesTags: ["Menu"],
    }),

    updateMenuItem: builder.mutation({
      query: ({ id, formData }) => ({
        url: `/menu/${id}`,
        method: "PUT",
        body: formData,
      }),
      invalidatesTags: ["Menu"],
    }),

    deleteMenuItem: builder.mutation({
      query: (id) => ({
        url: `/menu/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Menu"],
    }),

    updateAvailability: builder.mutation({
      query: ({ id, isAvailable }) => ({
        url: `/menu/${id}/availability`,
        method: "PATCH",
        body: { isAvailable },
      }),
      invalidatesTags: ["Menu"],
    }),
  }),
});

export const {
  useCreateMenuItemMutation,
  useGetAllMenuItemsQuery,
  useGetMenuItemByIdQuery,
  useUpdateMenuItemMutation,
  useDeleteMenuItemMutation,
  useUpdateAvailabilityMutation,
} = menuApi;
