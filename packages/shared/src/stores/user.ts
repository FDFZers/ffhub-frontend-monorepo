import cookies from "js-cookie";
import { create } from "zustand";

import type { RegisteredTokenClaims, BannedResponse } from "../api/auth/types.ts";
import type { User } from "../api/user/types.ts";

import { getClaims } from "../api/auth/api.ts";
import { ACCESS_TOKEN_KEY, ApiError } from "../api/types.ts";

/**
 * 登录状态机：
 * - loading：正在恢复会话（启动或手动重试）
 * - authenticated：有有效声明，可以进入应用
 * - guest：确认没有有效会话（只有 401 才会进入）
 * - banned：账号被封禁，展示封禁信息
 * - unavailable：账号服务不可用（网络 / 5xx / 非 JSON），展示故障页而不是跳登录页
 */
export type AuthStatus = "loading" | "authenticated" | "guest" | "banned" | "unavailable";

interface UserState {
  status: AuthStatus;
  claims: RegisteredTokenClaims | null;
  user: User | null;
  ban: BannedResponse | null;
  error: string | null;
  /** 访问令牌副本；Cookie 到期后仍保留，用于触发刷新。 */
  accessToken: string | null;

  restore: () => Promise<void>;
  syncAccessToken: () => string | null;
  setAccessToken: (token: string | null) => void;
  syncClaims: () => Promise<RegisteredTokenClaims | null>;
  setUser: (user: User | null) => void;
  markAuthenticated: (claims: RegisteredTokenClaims) => void;
  markGuest: () => void;
  markBanned: (ban: BannedResponse) => void;
  markUnavailable: (error: unknown) => void;
  signOut: () => void;
}

/** 后端认证错误码：令牌无效/过期或会话不存在，说明没有有效登录态。 */
const AUTH_ERROR_CODES = new Set(["invalid_token", "token_expired", "session_missing"]);

function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && AUTH_ERROR_CODES.has(error.code);
}

function describeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "账号服务暂时不可用";
}

export const useUserStore = create<UserState>()((set, get) => ({
  status: "loading",
  claims: null,
  user: null,
  ban: null,
  error: null,
  accessToken: cookies.get(ACCESS_TOKEN_KEY) ?? null,

  restore: async () => {
    set({ status: "loading", error: null });

    try {
      // 401 会由 axios 拦截器用 session_token 刷新后重试；刷新失败时抛出刷新接口的错误。
      const claims = await getClaims();
      set({
        claims,
        accessToken: cookies.get(ACCESS_TOKEN_KEY) ?? null,
        status: "authenticated",
        error: null,
      });
    } catch (error) {
      // 拦截器刷新时发现封禁，已经同步标记过状态，这里不再覆盖。
      if (get().status === "banned") return;

      if (isUnauthorized(error)) {
        set({ claims: null, user: null, accessToken: null, status: "guest", error: null });
        return;
      }

      set({ status: "unavailable", error: describeError(error) });
    }
  },

  syncClaims: async () => {
    try {
      const claims = await getClaims();
      set({
        claims,
        accessToken: cookies.get(ACCESS_TOKEN_KEY) ?? null,
        status: "authenticated",
        error: null,
      });
      return claims;
    } catch (error) {
      if (isUnauthorized(error)) {
        set({ claims: null, user: null, accessToken: null, status: "guest", error: null });
        return null;
      }
      // 其他错误交给调用方处理，不在这里把整页降级成故障页。
      throw error;
    }
  },

  setUser: (user) => set({ user }),

  markAuthenticated: (claims) =>
    set({
      claims,
      accessToken: cookies.get(ACCESS_TOKEN_KEY) ?? null,
      status: "authenticated",
      error: null,
    }),

  syncAccessToken: () => {
    const token = cookies.get(ACCESS_TOKEN_KEY) ?? null;
    set({ accessToken: token });
    return token;
  },

  setAccessToken: (accessToken) => set({ accessToken }),

  markGuest: () =>
    set({
      status: "guest",
      claims: null,
      user: null,
      ban: null,
      error: null,
      accessToken: null,
    }),

  markBanned: (ban) =>
    set({
      status: "banned",
      claims: null,
      user: null,
      ban,
      error: null,
      accessToken: null,
    }),

  markUnavailable: (error) => set({ status: "unavailable", error: describeError(error) }),

  signOut: () =>
    set({
      status: "guest",
      claims: null,
      user: null,
      ban: null,
      error: null,
      accessToken: null,
    }),
}));

let restorePromise: Promise<void> | null = null;

/** 启动或故障页重试时恢复会话；同一时刻只跑一次，避免并发请求。 */
export function restoreSession(): Promise<void> {
  restorePromise ??= useUserStore
    .getState()
    .restore()
    .finally(() => {
      restorePromise = null;
    });
  return restorePromise;
}

export const selectPermissions = (s: UserState) => s.claims?.permissions ?? [];
export const selectAccessToken = (s: UserState) => s.accessToken;
export const selectIsAuthenticated = (s: UserState) => s.status === "authenticated";
export const selectUserId = (s: UserState) => s.claims?.user_id ?? null;
export const selectIsTemporary = (s: UserState) => s.claims?.is_temporary ?? false;
