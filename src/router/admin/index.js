const admin = [
  {
    path: "/admin/",
    name: "adminIndex",
    meta: {
      requiresAuth: true,
    },
    component: () =>
      import(/* webpackChunkName: "admin" */ "@/views/Admin/AdminHome.vue"),
  },
  {
    path: "/admin/login/",
    name: "login",
    component: () =>
      import(/* webpackChunkName: "admin" */ "@/views/Admin/Login.vue"),
  },
  {
    path: "/admin/logout/",
    name: "logout",
    component: () =>
      import(/* webpackChunkName: "admin" */ "@/views/Admin/Logout.vue"),
  },
  {
    path: "/admin/colors/",
    name: "adminColorPalette",
    meta: {
      requiresAuth: true,
    },
    component: () =>
      import(/* webpackChunkName: "admin" */ "@/views/Admin/Colors.vue"),
  },
];

export { admin };
