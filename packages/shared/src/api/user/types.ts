import type { DateString } from "../../utils/types.ts";

export type UserType = "student" | "teacher";
export type School = "fdfz" | "ffxh" | "ffqp" | "ffpd" | "ffja";
export type Visibility = "public" | "friends" | "private";

export interface PermissionInfo {
  id: number;
  app_id: number;
  value: string;
  description: string;
  parents: number[];
  created_at: DateString;
  updated_at: DateString;
}

export interface UserPermission {
  id: number;
  user_id: number;
  permission: string;
  enabled: boolean;
  valid_from?: DateString;
  valid_until?: DateString;
  created_at: DateString;
  updated_at: DateString;
  note: string;
}

export interface UserPassword {
  user_id: number;
  password: string;
  updated_at: DateString;
}

export interface UserTOTP {
  user_id: number;
  secret: string;
  updated_at: DateString;
}

export interface UserSession {
  uuid: string;
  user_id: number;

  session_token_hash: string;
  is_temporary: boolean;

  created_at: DateString;
  updated_at: DateString;
  expires_at: DateString;
  last_used_at?: DateString;
  revoked_at?: DateString;

  last_ip?: string;
  last_user_agent: string;
}

export interface Visibilities {
  real_name: Visibility;
  followers: Visibility;
  following: Visibility;
  /** 在线状态可见性，默认 private。 */
  presence: Visibility;
}

/** 用户资料中附带的在线状态摘要，对应后端 presencesvc.View。 */
export interface ProfilePresence {
  user_id: number;
  online: boolean;
  last_seen_at: DateString | null;
  last_seen_app_id: number | null;
}

/** 用户资料中附带的置顶统计项，只含展示所需字段。 */
export interface ProfilePinnedStat {
  name: string;
  value: number;
  pin_position: number;
  app: {
    id: number;
    namespace: string;
  };
}

/** 后端 filterProfiles 过滤后的用户资料；无权限/不可见字段不会出现在响应里。 */
export interface UserProfile {
  id: number;
  username?: string;
  nickname?: string | null;
  deleted?: boolean;
  type?: UserType;
  school?: School;
  student_num?: string | null;
  real_name?: string;
  signature?: string;
  bio?: string;
  visibilities?: Visibilities;
  password_reset_required?: boolean;
  /** 仅对通过可见性检查的未注销用户返回；读取失败时后端省略该字段。 */
  presence?: ProfilePresence;
  /** 调用方可见的置顶统计项；无 stats 读取权限时省略。 */
  stats?: ProfilePinnedStat[];
  /** 总经验；无经验读取权限时省略。 */
  experience?: number;
  /** 由总经验换算的等级（1–20）；无经验读取权限时省略。 */
  level?: number;
}

/** 一个曾用用户名及其停用时间。 */
export interface UsernameHistoryEntry {
  username: string;
  changed_at: DateString;
}

/** 曾用用户名列表；id 省略时为当前用户。 */
export interface UsernameHistoryResponse {
  user_id: number;
  current_username: string;
  count: number;
  data: UsernameHistoryEntry[];
}

export type Relationship = "none" | "followed" | "following" | "friends";

export interface RelationshipResponse {
  relationship: Relationship;
}

export interface RelationListResponse {
  count: number;
  data: UserProfile[];
}

/** 用户为他人设置的备注名称，仅设置者本人可见；同一对用户只保留一条。 */
export interface UserRemark {
  owner_user_id: number;
  target_user_id: number;
  remark: string;
  created_at: DateString;
  updated_at: DateString;
}

export interface UserRemarkListResponse {
  count: number;
  data: UserRemark[];
}

/** 查询单个备注的结果；未设置时 remark 为 null。 */
export interface UserRemarkResponse {
  target_user_id: number;
  remark: string | null;
  created_at?: DateString;
  updated_at?: DateString;
}

export interface UserBanStatus {
  banned: boolean;
  reason?: string;
  end_time?: DateString | null;
}

export interface User {
  id: number;
  username: string;

  type: UserType;
  student_num?: string;
  real_name: string;
  school: School;

  nickname?: string;
  signature: string;
  bio: string;

  visibilities: Visibilities;

  /** 管理员创建账号或重置密码后，用户下次登录应重设密码。 */
  password_reset_required: boolean;

  created_at: DateString;
  updated_at: DateString;
  deleted_at: DateString | null;
}

export interface UserBan {
  id: number;
  user_id: number;
  reason: string;
  end_time?: DateString;
  created_at: DateString;
  enabled: boolean;
}

export interface UserEmail {
  id: number;
  user_id: number;
  email: string;
  created_at: DateString;
  deleted_at: DateString | null;
}

export interface UserQQ {
  id: number;
  user_id: number;
  qq: string;
  created_at: DateString;
  deleted_at: DateString | null;
}
