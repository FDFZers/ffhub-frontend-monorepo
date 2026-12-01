import { Navigate, Outlet, useLocation } from "react-router";

import AccountBanned from "../components/AccountBanned.tsx";
import AuthServiceUnavailable from "../components/AuthServiceUnavailable.tsx";
import { restoreSession, useUserStore } from "../stores/user.ts";
import ExternalRedirect from "./ExternalRedirect.tsx";
import { resolveAppRedirect } from "./redirect.ts";

interface RequireAuthProps {
  /** 未登录时跳转的登录页地址；跨应用时传入 AUTH_URL。 */
  loginURL?: string;
}

/**
 * 需要登录的页面：
 * - loading：交给外层 LoadingOverlay
 * - unavailable：渲染故障页，绝不跳登录页（否则会与 auth 互相弹跳）
 * - banned：渲染封禁页
 * - guest：跳转登录页
 */
export function RequireAuth({ loginURL }: RequireAuthProps = {}) {
  const location = useLocation();
  const status = useUserStore((state) => state.status);
  const ban = useUserStore((state) => state.ban);
  const error = useUserStore((state) => state.error);

  if (status === "loading") return null;
  if (status === "banned" && ban) return <AccountBanned ban={ban} />;
  if (status === "unavailable") {
    return <AuthServiceUnavailable message={error} onRetry={() => void restoreSession()} />;
  }

  if (status !== "authenticated") {
    if (!loginURL) {
      return <Navigate to="/login" replace state={{ from: location }} />;
    }

    const url = new URL(loginURL, window.location.origin);
    url.searchParams.set("redirect", window.location.href);
    return <ExternalRedirect to={url.toString()} />;
  }

  return <Outlet />;
}

/**
 * 仅拦截封禁账号：登录与未登录都可以访问的页面使用（注册、找回密码、查询审批状态等）。
 * 不改变访客/已登录状态，只保证封禁账号看到封禁页。
 */
export function RequireNotBanned() {
  const status = useUserStore((state) => state.status);
  const ban = useUserStore((state) => state.ban);

  if (status === "loading") return null;
  if (status === "banned" && ban) return <AccountBanned ban={ban} />;

  return <Outlet />;
}

/** 仅未登录可访问的页面（如登录页）；已登录或封禁时给出对应页面。 */
export function RequireGuest() {
  const location = useLocation();
  const status = useUserStore((state) => state.status);
  const ban = useUserStore((state) => state.ban);
  const error = useUserStore((state) => state.error);

  if (status === "loading") return null;
  if (status === "banned" && ban) return <AccountBanned ban={ban} />;
  if (status === "unavailable") {
    return <AuthServiceUnavailable message={error} onRetry={() => void restoreSession()} />;
  }

  if (status === "authenticated") {
    // 带上 ?redirect= 时回到原始目标（例如 OAuth 授权页），避免被丢回 space 首页。
    return <ExternalRedirect to={resolveAppRedirect(location.search)} />;
  }

  return <Outlet />;
}
