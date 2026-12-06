// where each role lands after login
export const homeFor = (user) => {
  if (user?.role === "admin") return "/admin/platform";
  if (user?.role === "faculty" || user?.isAdmin) return "/admin/overview";
  return "/dashboard";
};
