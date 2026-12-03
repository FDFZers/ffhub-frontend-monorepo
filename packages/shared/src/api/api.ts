import type {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";

import axios from "axios";
import cookies from "js-cookie";

import { useUserStore } from "../stores/user.ts";
import { refreshSession } from "./auth/api.ts";
import { ACCESS_TOKEN_KEY, API_STUDENT_ID, ApiError, type ApiErrorInfo } from "./types.ts";

declare module "axios" {
  export interface AxiosRequestConfig {
    withToken?: boolean;
    /** 本次请求是否带上了访问令牌。 */
    _hadToken?: boolean;
    /** 没有访问令牌时也允许尝试刷新；仅会话恢复的 claims 请求需要。 */
    refreshWithoutToken?: boolean;
    skipRefresh?: boolean;
    _retried?: boolean;
  }
}

export const client: AxiosInstance = axios.create({
  withCredentials: true,
  // 避免网络异常时请求永久挂起（例如启动时刷新会话、校园网 IP 检测）。
  timeout: 60_000,
});

function toApiError(error: AxiosError): ApiError {
  if (!error.response) {
    return new ApiError({ error: "client_error", details: ["网络错误", error.message] }, 0);
  }

  const status = error.response.status;
  const data = error.response.data;

  const contentType = String(error.response.headers?.["content-type"] ?? "");
  if (contentType.includes("text/html")) {
    throw new ApiError(
      {
        error: "client_error",
        details: ["接口返回了 HTML 页面"],
      },
      status,
    );
  }

  if (data && typeof data === "object" && "error" in data) {
    return new ApiError(data as ApiErrorInfo, status);
  }

  return new ApiError(
    {
      error: "unknown",
      details: [`响应码：${status}`, "未知错误"],
    },
    status,
  );
}

/** 尝试刷新一次；封禁时标记状态并返回 banned。 */
async function attemptRefresh(): Promise<"ok" | "banned"> {
  const ban = await refreshSession();
  if (ban.banned) {
    useUserStore.getState().markBanned(ban);
    return "banned";
  }
  useUserStore.getState().syncAccessToken();
  return "ok";
}

let refreshPromise: Promise<"ok" | "banned"> | null = null;

/**
 * 用 HttpOnly 的 session_token 换发新访问令牌，返回刷新结果：
 * - ok：新令牌已写入 Cookie，后续请求会重试；
 * - banned：账号被封禁，状态已标记，调用方按失败返回，由守卫切换到封禁页；
 * - 抛错：session_missing / invalid_token 标记为未登录；其他错误不动状态，
 *   交给调用方判定为「服务不可用」。
 * invalid_token 还可能是另一个标签页刚轮换了会话令牌（Cookie 已更新），
 * 会先用最新 Cookie 重试一次，避免多标签页同时刷新时被误判为未登录。
 */
function refreshAccessToken(): Promise<"ok" | "banned"> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      return await attemptRefresh();
    } catch (error: any) {
      // invalid_token 可能是另一个标签页刚轮换了会话令牌（Cookie 已更新），
      // 用最新 Cookie 再试一次，避免多标签页同时刷新时被误判为未登录。
      if (error.code === "invalid_token") {
        try {
          return await attemptRefresh();
        } catch (retryError: any) {
          if (retryError.code == "session_missing") {
            useUserStore.getState().markGuest();
          }
          throw retryError;
        }
      }

      if (error.code === "session_missing") {
        useUserStore.getState().markGuest();
      }
      throw error;
    }
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

function shouldAttemptRefresh(
  apiError: ApiError,
  config: InternalAxiosRequestConfig | undefined,
): boolean {
  if (!config) return false;
  if (config._retried || config.skipRefresh) return false;
  if (!config._hadToken && !config.refreshWithoutToken) return false;
  return ["token_expired", "invalid_token"].includes(apiError.code);
}

function setupInterceptors(client: AxiosInstance): void {
  client.interceptors.request.use((config) => {
    // 对外接口 /api/v1 的 CORS 使用 AllowAllOrigins（响应头为 *），浏览器会拒绝
    // 携带 Cookie 的跨域请求，因此公开接口一律不发送凭据。
    if (config.baseURL === API_STUDENT_ID) {
      config.withCredentials = false;
    }

    const withToken = config.withToken ?? true;
    if (withToken) {
      const cookieToken = cookies.get(ACCESS_TOKEN_KEY) ?? null;
      const store = useUserStore.getState();
      if (cookieToken && cookieToken !== store.accessToken) {
        store.setAccessToken(cookieToken);
      }

      // 访问令牌 Cookie 的 maxAge 与令牌 TTL 一致，15 分钟后浏览器会删除它。
      // Store 里保留副本，既能判断“曾经持有令牌”，又能在请求返回 token_expired
      // 时触发刷新，而不是因为 Cookie 消失被当成访客直接失败。
      const token = cookieToken ?? store.accessToken;
      if (token) {
        config._hadToken = true;
        if (config.headers instanceof axios.AxiosHeaders) {
          config.headers.set("Authorization", `Bearer ${token}`);
        } else if (config.headers) {
          (config.headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
        } else {
          config.headers = { Authorization: `Bearer ${token}` } as never;
        }
      }
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const apiError = toApiError(error);
      const config = error.config;

      if (!shouldAttemptRefresh(apiError, config)) {
        return Promise.reject(apiError);
      }

      try {
        const result = await refreshAccessToken();
        if (result === "banned") {
          // 状态已标记为封禁，原始请求按失败返回；页面由守卫切换到封禁页。
          return Promise.reject(apiError);
        }
      } catch (refreshError) {
        // 把刷新阶段的错误交给调用方
        return Promise.reject(refreshError);
      }

      config!._retried = true;
      return client.request(config!);
    },
  );
}

setupInterceptors(client);

export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  return (await client.request<T>(config)).data;
}
