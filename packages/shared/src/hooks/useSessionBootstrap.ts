import { useEffect } from "react";

import { restoreSession, useUserStore } from "../stores/user.ts";

/**
 * 启动时恢复登录态：尝试取令牌声明，必要时由 axios 拦截器用 session_token 刷新。
 * 返回是否已完成首次恢复，供 LoadingOverlay 结束启动动画。
 */
export function useSessionBootstrap(): boolean {
  const status = useUserStore((state) => state.status);

  useEffect(() => {
    if (useUserStore.getState().status === "loading") void restoreSession();
  }, []);

  return status !== "loading";
}
