import cookies from "js-cookie";

import type { RegisteredTokenClaims } from "./auth/types.ts";

import { ACCESS_TOKEN_KEY, API_STUDENT_ID_INTERNAL } from "./types.ts";

/** 访问令牌内只保存权限 ID 与少量元数据，权限串与应用列表由 claims 接口解析。 */
const CLAIMS_URL = new URL("auth/claims", API_STUDENT_ID_INTERNAL).toString();

const SESSION_HINT_KEY = "ffhub.session_hint";

/** localStorage 在隐私模式或被策略禁用时可能抛错，读写失败一律按“没有提示”处理。 */
function hintStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/**
 * 是否在本浏览器登录过。
 * `session_token` 是 HttpOnly Cookie，前端无法判断其是否存在；用这个本地标记
 * 避免未登录访客每次打开 auth 页面都发一次必然 401 的刷新请求。
 */
export function hasSessionHint(): boolean {
  try {
    return hintStorage()?.getItem(SESSION_HINT_KEY) === "1";
  } catch {
    return false;
  }
}

export function markSessionHint(): void {
  try {
    hintStorage()?.setItem(SESSION_HINT_KEY, "1");
  } catch {
    // 忽略存储不可用；只是自动恢复会话失效，不影响正常登录。
  }
}

export function clearSessionHint(): void {
  try {
    hintStorage()?.removeItem(SESSION_HINT_KEY);
  } catch {
    // 同上。
  }
}

export function readAccessToken(): string | undefined {
  return cookies.get(ACCESS_TOKEN_KEY);
}

/**
 * 令牌校验失败且「不是未登录」的情况：接口不可达或返回了非预期内容。
 * 之所以要和「未登录」区分开，是因为把基础设施故障当成未登录会让 space 与 auth
 * 互相跳转（space 判定未登录→auth，auth 判定已登录→space，形成死循环）。
 */
export type TokenVerifyErrorKind = "network" | "invalid_response";

export class TokenVerifyError extends Error {
  readonly kind: TokenVerifyErrorKind;

  constructor(kind: TokenVerifyErrorKind, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "TokenVerifyError";
    this.kind = kind;
  }
}

export function isTokenVerifyError(error: unknown): error is TokenVerifyError {
  return error instanceof TokenVerifyError;
}

export async function verifyAccessToken(): Promise<RegisteredTokenClaims | undefined> {
  const token = readAccessToken();
  if (!token) return undefined;

  // 签名与有效期由服务端校验；这里只取回可读声明（权限串、名下应用等）。
  let res: Response;
  try {
    res = await fetch(CLAIMS_URL, {
      headers: { Authorization: `Bearer ${token}` },
      credentials: "include",
    });
  } catch (cause) {
    throw new TokenVerifyError("network", "无法连接账号服务", { cause });
  }

  // 401/403 是明确的「令牌无效」，按未登录处理；其余非 2xx 属于服务异常。
  if (res.status === 401 || res.status === 403) return undefined;
  if (!res.ok) {
    throw new TokenVerifyError("invalid_response", `账号服务返回异常状态 ${res.status}`);
  }

  // 常见故障：开发代理未生效时，接口路径会命中前端路由并返回 index.html。
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new TokenVerifyError(
      "invalid_response",
      `账号服务返回了非 JSON 响应（${contentType || "未知类型"}），请检查接口代理是否生效`,
    );
  }

  let payload: unknown;
  try {
    payload = await res.json();
  } catch (cause) {
    throw new TokenVerifyError("invalid_response", "账号服务返回内容无法解析", { cause });
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    typeof (payload as RegisteredTokenClaims).user_id !== "number"
  ) {
    throw new TokenVerifyError("invalid_response", "账号服务返回内容缺少令牌声明");
  }

  return payload as RegisteredTokenClaims;
}
