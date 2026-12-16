import { baseApi } from "./baseApi";

export const customerMenuApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCustomerCategories: builder.query({
      query: () => "/customer/categories",
      extraOptions: {
        skipStaffRefresh: true,
        guestAuth: true,
      },
      providesTags: ["Category"],
    }),

    getCustomerMenu: builder.query({
      query: (params) => ({
        url: "/customer/menu",
        params,
      }),
      extraOptions: {
        skipStaffRefresh: true,
        guestAuth: true,
      },
      providesTags: ["Menu"],
    }),

    getCustomerMenuItem: builder.query({
      query: (id) => `/customer/menu/${id}`,
      extraOptions: {
        skipStaffRefresh: true,
        guestAuth: true,
      },
      providesTags: ["Menu"],
    }),
  }),
});

export const {
  useGetCustomerCategoriesQuery,
  useGetCustomerMenuQuery,
  useGetCustomerMenuItemQuery,
} = customerMenuApi;
