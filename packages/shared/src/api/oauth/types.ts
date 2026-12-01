import type { DateString } from "../../utils/types.ts";
import type { AppInfo } from "../apps/types.ts";

export interface OAuthPermissionInfo {
  permission: string;
  description: string;
  /** 定义该权限的应用名称（权限命名空间所有者）。 */
  source_app?: string;
  granted: boolean;
  reason?: string;
}

/** 授权确认页可附加的授权项：应用是否有能力、用户是否全局允许、当前是否勾选。 */
export interface ConsentOptions {
  /** 应用是否具备发送通知的能力（取决于客户端类型与密钥）。 */
  notifications_available: boolean;
  allow_notifications: boolean;
  /** 用户在账号安全中是否允许第三方应用发送通知。 */
  user_notifications_enabled: boolean;
  /** 应用是否有可写入的统计项。 */
  stats_available: boolean;
  allow_stats: boolean;
  /** 管理员已允许该应用调整用户经验；授权有效期内即可生效，没有单独的开关。 */
  experience_available: boolean;
}

/** GET /api/v1/oauth/authorize 的确认页数据。 */
export interface AuthorizationPreview extends ConsentOptions {
  request_id: string;
  expires_in: number;
  app: AppInfo;
  redirect_uri: string;
  state: string;
  permissions: OAuthPermissionInfo[];
  already_authorized: boolean;
}

export interface AuthorizationDecisionResponse {
  redirect_to: string;
}

export type DeviceAuthStatus = "pending" | "approved" | "denied";

export interface DeviceAuthorizationPreview extends ConsentOptions {
  app: AppInfo;
  user_code: string;
  permissions: OAuthPermissionInfo[];
  status: DeviceAuthStatus;
  expires_at: DateString;
}
