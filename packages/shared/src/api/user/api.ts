import type { SearchInfo, SearchRequest, SearchResponse } from "../search.ts";
import type {
  RelationshipResponse,
  RelationListResponse,
  School,
  UserBanStatus,
  UsernameHistoryResponse,
  UserRemark,
  UserRemarkListResponse,
  UserRemarkResponse,
  UserProfile,
  UserType,
  Visibilities,
} from "./types.ts";

import { request } from "../api.ts";
import { API_STUDENT_ID, API_STUDENT_ID_INTERNAL } from "../types.ts";
import {
  shouldFallbackToUpload,
  maxImageUploadBytes,
  reusableImageTypes,
  sha512Hex,
} from "../upload.ts";

// ---------------------------------------------------------------------------
// 资料
// ---------------------------------------------------------------------------

export function getMyProfile(): Promise<UserProfile> {
  return request<UserProfile>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: "/user/profile",
  });
}

/** 查询其他用户资料；v1 只保留自己的资料，指定用户走 internal。 */
export function getUserProfileByID(id: number): Promise<UserProfile> {
  return request<UserProfile>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/profile/id/${id}`,
  });
}

export function getUserProfileByUsername(username: string): Promise<UserProfile> {
  return request<UserProfile>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/profile/username/${encodeURIComponent(username)}`,
  });
}

/** 曾用用户名列表；id 省略时查询自己。 */
export function getUsernameHistory(id?: number): Promise<UsernameHistoryResponse> {
  return request<UsernameHistoryResponse>({
    method: "GET",
    baseURL: id === undefined ? API_STUDENT_ID : API_STUDENT_ID_INTERNAL,
    url: id === undefined ? "/user/username/history" : `/user/username/history/${id}`,
  });
}

export interface UpdateMyProfileRequest {
  nickname?: string;
  signature?: string;
  bio?: string;
  visibilities?: Partial<Visibilities>;
}

export interface UpdateUserProfileRequest extends UpdateMyProfileRequest {
  username?: string;
  real_name?: string;
  school?: School;
  student_num?: string;
}

export function updateMyProfile(body: UpdateMyProfileRequest): Promise<UserProfile> {
  return request<UserProfile>({
    method: "PATCH",
    baseURL: API_STUDENT_ID,
    url: "/user/profile",
    data: body,
  });
}

/** 管理员修改指定用户资料；v1 只支持修改自己。 */
export function updateUserProfile(
  id: number,
  body: UpdateUserProfileRequest,
): Promise<UserProfile> {
  return request<UserProfile>({
    method: "PATCH",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/profile/id/${id}`,
    data: body,
  });
}

// ---------------------------------------------------------------------------
// 头像 / 背景图
// ---------------------------------------------------------------------------

export type ProfileImageKind = "avatar" | "banner";

function profileImagePath(kind: ProfileImageKind, userID?: number): string {
  return userID === undefined ? `/user/${kind}` : `/user/${kind}/${userID}`;
}

/**
 * 供 <img> 使用的资料图片地址；接口需要登录，浏览器会携带 access_token Cookie。
 * 指定用户时走 internal（v1 只保留自己的 /user/{avatar|banner}）。
 */
export function profileImageURL(kind: ProfileImageKind, userID?: number): string {
  const base = userID === undefined ? API_STUDENT_ID : API_STUDENT_ID_INTERNAL;
  return new URL(profileImagePath(kind, userID).replace(/^\//, ""), base).toString();
}

/**
 * 上传资料图片：先按 SHA-512 复用 filestore 中已有的内容（一次请求、不传文件），
 * 服务端返回 upload_required 或类型与内容不一致时，再回退到 multipart 上传。
 */
export async function uploadProfileImage(
  kind: ProfileImageKind,
  file: File,
  userID?: number,
): Promise<void> {
  if (reusableImageTypes.has(file.type) && file.size <= maxImageUploadBytes) {
    const sha512 = await sha512Hex(file);
    if (sha512) {
      try {
        await request({
          method: "PUT",
          baseURL: userID === undefined ? API_STUDENT_ID : API_STUDENT_ID_INTERNAL,
          url: profileImagePath(kind, userID),
          data: { sha512, content_type: file.type },
        });
        return;
      } catch (error) {
        if (!shouldFallbackToUpload(error)) throw error;
      }
    }
  }

  const form = new FormData();
  form.append(kind, file);
  await request({
    method: "PUT",
    baseURL: userID === undefined ? API_STUDENT_ID : API_STUDENT_ID_INTERNAL,
    url: profileImagePath(kind, userID),
    data: form,
    timeout: 60_000,
  });
}

export async function deleteProfileImage(kind: ProfileImageKind, userID?: number): Promise<void> {
  await request({
    method: "DELETE",
    baseURL: userID === undefined ? API_STUDENT_ID : API_STUDENT_ID_INTERNAL,
    url: profileImagePath(kind, userID),
  });
}

// ---------------------------------------------------------------------------
// 关注关系
// ---------------------------------------------------------------------------

export function getRelationship(userID: number): Promise<RelationshipResponse> {
  return request<RelationshipResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: `/user/relation/query/${userID}`,
  });
}

export function followUser(userID: number): Promise<RelationshipResponse> {
  return request<RelationshipResponse>({
    method: "POST",
    baseURL: API_STUDENT_ID,
    url: `/user/relation/follow/${userID}`,
  });
}

export function unfollowUser(userID: number): Promise<RelationshipResponse> {
  return request<RelationshipResponse>({
    method: "DELETE",
    baseURL: API_STUDENT_ID,
    url: `/user/relation/follow/${userID}`,
  });
}

/** 管理员代指定用户关注/取关他人；需要 users.relation.write 类的管理权限。 */
export function followUserAs(userID: number, targetUserID: number): Promise<RelationshipResponse> {
  return request<RelationshipResponse>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/relation/follow/${userID}/${targetUserID}`,
  });
}

export function unfollowUserAs(
  userID: number,
  targetUserID: number,
): Promise<RelationshipResponse> {
  return request<RelationshipResponse>({
    method: "DELETE",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/relation/follow/${userID}/${targetUserID}`,
  });
}

export type RelationKind = "following" | "followers" | "friends";

export function getRelationCount(kind: RelationKind, userID?: number): Promise<{ count: number }> {
  return request<{ count: number }>({
    method: "GET",
    baseURL: userID === undefined ? API_STUDENT_ID : API_STUDENT_ID_INTERNAL,
    url:
      userID === undefined
        ? `/user/relation/count/${kind}`
        : `/user/relation/count/${kind}/${userID}`,
  });
}

export function getRelationList(
  kind: RelationKind,
  options: { userID?: number; limit?: number; offset?: number } = {},
): Promise<RelationListResponse> {
  const { userID, limit = 20, offset = 0 } = options;
  return request<RelationListResponse>({
    method: "GET",
    baseURL: userID === undefined ? API_STUDENT_ID : API_STUDENT_ID_INTERNAL,
    url:
      userID === undefined
        ? `/user/relation/list/${kind}`
        : `/user/relation/list/${kind}/${userID}`,
    params: { limit, offset },
  });
}

// ---------------------------------------------------------------------------
// 备注名称（自己为他人设置，仅自己可见）
// ---------------------------------------------------------------------------

/** 列出自己为他人设置的全部备注。 */
export function listMyRemarks(): Promise<UserRemarkListResponse> {
  return request<UserRemarkListResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: "/user/remarks",
  });
}

/** 查询自己对某个用户的备注；未设置时 remark 为 null。 */
export function getMyRemark(targetUserID: number): Promise<UserRemarkResponse> {
  return request<UserRemarkResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: `/user/remarks/${targetUserID}`,
  });
}

/** 设置或更新自己对某个用户的备注名称（1–32 个字符，不能给自己设置）。 */
export function setMyRemark(targetUserID: number, remark: string): Promise<UserRemark> {
  return request<UserRemark>({
    method: "PUT",
    baseURL: API_STUDENT_ID,
    url: `/user/remarks/${targetUserID}`,
    data: { remark },
  });
}

/** 删除自己对某个用户的备注；未设置时同样成功。 */
export async function deleteMyRemark(targetUserID: number): Promise<void> {
  await request({
    method: "DELETE",
    baseURL: API_STUDENT_ID,
    url: `/user/remarks/${targetUserID}`,
  });
}

// 管理员接口：读取/管理任意用户为他人设置的备注（users.remark.read / users.remark.write）。

export function listUserRemarks(userID: number): Promise<UserRemarkListResponse> {
  return request<UserRemarkListResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/remarks/${userID}`,
  });
}

export function getUserRemark(userID: number, targetUserID: number): Promise<UserRemarkResponse> {
  return request<UserRemarkResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/remarks/${userID}/${targetUserID}`,
  });
}

export function setUserRemark(
  userID: number,
  targetUserID: number,
  remark: string,
): Promise<UserRemark> {
  return request<UserRemark>({
    method: "PUT",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/remarks/${userID}/${targetUserID}`,
    data: { remark },
  });
}

export async function deleteUserRemark(userID: number, targetUserID: number): Promise<void> {
  await request({
    method: "DELETE",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/remarks/${userID}/${targetUserID}`,
  });
}

// ---------------------------------------------------------------------------
// 用户搜索（需要 users.list 权限）
// ---------------------------------------------------------------------------

export function getUserSearchInfo(): Promise<SearchInfo> {
  return request<SearchInfo>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/user/search/info",
  });
}

export function searchUsers(body: SearchRequest): Promise<SearchResponse<UserProfile>> {
  return request<SearchResponse<UserProfile>>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/user/search/query",
    data: body,
  });
}

// ---------------------------------------------------------------------------
// 管理员创建账号 / 重置密码
// ---------------------------------------------------------------------------

export interface CreateUserRequest {
  username: string;
  nickname?: string;
  type: UserType;
  student_num?: string;
  real_name: string;
  school: School;
  password: string;
  /** 是否要求用户下次登录后重设密码，缺省时后端按 true 处理。 */
  require_password_reset?: boolean;
}

/** 管理员直接创建账号，不经过注册申请审核；需要 users.create 权限。 */
export function createUser(body: CreateUserRequest): Promise<UserProfile> {
  return request<UserProfile>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/user",
    data: body,
  });
}

export interface ResetUserPasswordRequest {
  new_password: string;
  /** 是否要求用户下次登录后重设密码，缺省时后端按 true 处理。 */
  require_password_reset?: boolean;
}

export interface ResetUserPasswordResponse {
  password_reset_required: boolean;
}

/** 管理员重置他人密码并撤销其全部会话；需要 users.password.write 权限。 */
export function resetUserPassword(
  userID: number,
  body: ResetUserPasswordRequest,
): Promise<ResetUserPasswordResponse> {
  return request<ResetUserPasswordResponse>({
    method: "PUT",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/security/password/reset/${userID}`,
    data: body,
  });
}

// ---------------------------------------------------------------------------
// 封禁 / 删除（管理员）
// ---------------------------------------------------------------------------

/** 查询自己的封禁状态；登录流程已处理封禁，这里供页面展示。 */
export function getMyBan(): Promise<UserBanStatus> {
  return request<UserBanStatus>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: "/user/ban",
  });
}

export function getUserBan(userID: number): Promise<UserBanStatus> {
  return request<UserBanStatus>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/ban/${userID}`,
  });
}

export interface BanUserRequest {
  reason: string;
  end_time?: string | null;
}

export async function banUser(userID: number, body: BanUserRequest): Promise<void> {
  await request({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/ban/${userID}`,
    data: body,
  });
}

export async function unbanUser(userID: number): Promise<void> {
  await request({
    method: "DELETE",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/user/ban/${userID}`,
  });
}

export async function deleteUser(userID: number): Promise<void> {
  await request({
    method: "DELETE",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/security/profile/${userID}`,
  });
}
