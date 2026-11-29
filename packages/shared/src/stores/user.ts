import { create } from "zustand";

import type { RegisteredTokenClaims } from "../api/auth/types.ts";
import type { TokenVerifyError } from "../api/token.ts";
import type { User } from "../api/user/types.ts";

import { isTokenVerifyError, verifyAccessToken } from "../api/token.ts";

interface UserState {
  user: User | null;
  claims: RegisteredTokenClaims | null;
  initialized: boolean;
  /** 令牌校验遇到基础设施故障时的错误；非空时不能当作「未登录」处理。 */
  authError: TokenVerifyError | null;

  syncClaims: () => Promise<RegisteredTokenClaims | null>;
  setUser: (user: User | null) => void;
  setInitialized: (v: boolean) => void;
  setAuthError: (error: TokenVerifyError | null) => void;
  clear: () => void;
}

export const useUserStore = create<UserState>()((set) => ({
  user: null,
  claims: null,
  initialized: false,
  authError: null,

  syncClaims: async () => {
    try {
      const claims = (await verifyAccessToken()) ?? null;
      set({ claims, authError: null });
      return claims;
    } catch (error) {
      if (isTokenVerifyError(error)) {
        // 接口不可用时保留仍未过期的旧 claims（刷新失败不影响已登录页面），
        // 同时记录错误交给守卫：启动阶段没有旧 claims 时渲染故障页而不是跳转登录。
        set((state) => ({
          claims: state.claims && selectIsLoggedIn(state) ? state.claims : null,
          authError: error,
        }));
        return null;
      }
      throw error;
    }
  },
  setUser: (user) => set({ user }),
  setInitialized: (initialized) => set({ initialized }),
  setAuthError: (authError) => set({ authError }),
  clear: () => set({ user: null, claims: null, authError: null }),
}));

export const selectPermissions = (s: UserState) => s.claims?.permissions ?? [];
export const selectIsLoggedIn = (s: UserState) =>
  !!s.claims?.exp && s.claims.exp * 1000 > Date.now();
export const selectUserId = (s: UserState) => s.claims?.user_id ?? null;
export const selectIsTemporary = (s: UserState) => s.claims?.is_temporary ?? false;
