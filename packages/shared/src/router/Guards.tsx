import { Navigate, Outlet, useLocation } from "react-router";

import AuthServiceUnavailable from "../components/AuthServiceUnavailable.tsx";
import { selectIsLoggedIn, useUserStore } from "../stores/user.ts";
import ExternalRedirect from "./ExternalRedirect.tsx";
import { resolveAppRedirect } from "./redirect.ts";

interface RequireAuthProps {
  /** 未登录时跳转的登录页地址；跨应用时传入 AUTH_URL。 */
  loginURL?: string;
}

export function RequireAuth({ loginURL }: RequireAuthProps = {}) {
  const location = useLocation();
  const loggedIn = useUserStore(selectIsLoggedIn);
  const authError = useUserStore((state) => state.authError);
  if (!loggedIn) {
    // 接口故障不等于未登录：跳转到登录页只会让 space 与 auth 互相弹跳。
    if (authError) return <AuthServiceUnavailable error={authError} />;

    if (!loginURL) {
      return <Navigate to="/login" replace state={{ from: location }} />;
    }

    const url = new URL(loginURL, window.location.origin);
    url.searchParams.set("redirect", window.location.href);
    return <ExternalRedirect to={url.toString()} />;
  }
  return <Outlet />;
}

export function RequireGuest() {
  const location = useLocation();
  const loggedIn = useUserStore(selectIsLoggedIn);
  const authError = useUserStore((state) => state.authError);
  if (!loggedIn && authError) return <AuthServiceUnavailable error={authError} />;
  if (loggedIn) {
    // 带上 ?redirect= 时回到原始目标（例如 OAuth 授权页），避免被丢回 space 首页。
    return <ExternalRedirect to={resolveAppRedirect(location.search)} />;
  }
  return <Outlet />;
}
