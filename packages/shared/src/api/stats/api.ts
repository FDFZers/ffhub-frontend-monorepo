import type {
  CreateStatDefinitionRequest,
  PinnedStatsResponse,
  StatDefinition,
  StatDefinitionListResponse,
  StatVisibilityInfo,
  StatVisibilitySetting,
  StatValuesResponse,
  UpdateStatDefinitionRequest,
  UserStatValuesResponse,
  UserStatsResponse,
} from "./types.ts";

import { request } from "../api.ts";
import { API_STUDENT_ID, API_STUDENT_ID_INTERNAL } from "../types.ts";

// ---------------------------------------------------------------------------
// 统计列表（需要 user.stats.read；他人的统计还要 users.stats.read[.allowed]）
// ---------------------------------------------------------------------------

/** 当前账号的统计列表。 */
export function getMyStats(): Promise<UserStatsResponse> {
  return request<UserStatsResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: "/stats/info",
  });
}

/** 指定用户的统计列表；可见性由统计项设置与调用方权限共同决定。 */
export function getUserStats(userID: number): Promise<UserStatsResponse> {
  return request<UserStatsResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/stats/info/${userID}`,
  });
}

/** 当前账号的置顶统计。 */
export function getMyPinnedStats(): Promise<PinnedStatsResponse> {
  return request<PinnedStatsResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: "/stats/info/sidebar",
  });
}

/** 指定用户的置顶统计。 */
export function getUserPinnedStats(userID: number): Promise<PinnedStatsResponse> {
  return request<PinnedStatsResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/stats/info/${userID}/sidebar`,
  });
}

// ---------------------------------------------------------------------------
// 置顶管理（需要 user.stats.write）
// ---------------------------------------------------------------------------

/** 全量替换置顶列表，数组顺序即展示顺序。 */
export function setPinnedStats(definitionIDs: number[]): Promise<PinnedStatsResponse> {
  return request<PinnedStatsResponse>({
    method: "PUT",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/stats/pin",
    data: { definition_ids: definitionIDs },
  });
}

/** 置顶单个统计项；position 缺省时追加到末尾。 */
export function pinStat(definitionID: number, position?: number): Promise<PinnedStatsResponse> {
  return request<PinnedStatsResponse>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/stats/pins/${definitionID}`,
    data: position === undefined ? {} : { position },
  });
}

/** 调整已置顶统计项的顺序。 */
export function movePinnedStat(
  definitionID: number,
  position: number,
): Promise<PinnedStatsResponse> {
  return request<PinnedStatsResponse>({
    method: "PUT",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/stats/pins/${definitionID}`,
    data: { position },
  });
}

/** 取消单个统计项置顶。 */
export function unpinStat(definitionID: number): Promise<PinnedStatsResponse> {
  return request<PinnedStatsResponse>({
    method: "DELETE",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/stats/pins/${definitionID}`,
  });
}

// ---------------------------------------------------------------------------
// 可见性（需要 user.stats.write）
// ---------------------------------------------------------------------------

/** 设置某个统计项的可见性；传 default 等价于恢复统计定义默认值。 */
export function setStatVisibility(
  definitionID: number,
  visibility: StatVisibilitySetting,
): Promise<StatVisibilityInfo> {
  return request<StatVisibilityInfo>({
    method: "PATCH",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/stats/visibility/${definitionID}`,
    data: { visibility },
  });
}

/** 清除可见性覆盖，回到统计定义默认值。 */
export function resetStatVisibility(definitionID: number): Promise<StatVisibilityInfo> {
  return request<StatVisibilityInfo>({
    method: "DELETE",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/stats/visibility/${definitionID}`,
  });
}

/** 查询某用户某统计项的可见性与来源；本人也可查询。 */
export function getStatVisibility(
  userID: number,
  definitionID: number,
): Promise<StatVisibilityInfo> {
  return request<StatVisibilityInfo>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/stats/visibilities/${userID}/${definitionID}`,
  });
}

// ---------------------------------------------------------------------------
// 管理端：应用统计定义（需要 app.read / app.update 或全局应用管理权限）
// ---------------------------------------------------------------------------

function appStatsBase(appID: number): string {
  return `/app/${appID}/stats`;
}

/** 列出应用的全部统计定义（含已归档，不含已删除）。 */
export function listAppStatDefinitions(appID: number): Promise<StatDefinitionListResponse> {
  return request<StatDefinitionListResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: appStatsBase(appID),
  });
}

/** 为应用创建统计项；未提供的可选项使用后端默认值。 */
export function createAppStatDefinition(
  appID: number,
  body: CreateStatDefinitionRequest,
): Promise<StatDefinition> {
  return request<StatDefinition>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: appStatsBase(appID),
    data: body,
  });
}

/** 修改统计定义；key 不可变更。 */
export function updateAppStatDefinition(
  appID: number,
  definitionID: number,
  body: UpdateStatDefinitionRequest,
): Promise<StatDefinition> {
  return request<StatDefinition>({
    method: "PATCH",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `${appStatsBase(appID)}/${definitionID}`,
    data: body,
  });
}

/** 删除统计定义；confirm_key 必须与统计项 key 一致，防止误删。 */
export async function deleteAppStatDefinition(
  appID: number,
  definitionID: number,
  confirmKey: string,
): Promise<void> {
  await request({
    method: "DELETE",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `${appStatsBase(appID)}/${definitionID}`,
    params: { confirm_key: confirmKey },
  });
}

/** 按给定顺序重排统计项，返回重排后的完整列表。 */
export function reorderAppStatDefinitions(
  appID: number,
  definitionIDs: number[],
): Promise<StatDefinitionListResponse> {
  return request<StatDefinitionListResponse>({
    method: "PUT",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `${appStatsBase(appID)}/order`,
    data: { definition_ids: definitionIDs },
  });
}

// ---------------------------------------------------------------------------
// 管理端：原始统计值（需要 users.stats.read）
// ---------------------------------------------------------------------------

export interface StatValuesQuery {
  appID?: number;
  definitionID?: number;
  /** 仅跨用户查询支持。 */
  userID?: number;
  /** 按用户名/昵称/学号等搜索关键词，仅跨用户查询支持。 */
  query?: string;
  limit?: number;
  offset?: number;
}

function statValueParams(filters: StatValuesQuery): Record<string, unknown> {
  const { appID, definitionID, userID, query, limit = 20, offset = 0 } = filters;
  return {
    app_id: appID,
    definition_id: definitionID,
    user_id: userID,
    query: query?.trim() ? query.trim() : undefined,
    limit,
    offset,
  };
}

/** 跨用户查看原始统计值，可按应用、统计项、用户与关键词筛选。 */
export function listStatValues(filters: StatValuesQuery = {}): Promise<StatValuesResponse> {
  return request<StatValuesResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/stats/values",
    params: statValueParams(filters),
  });
}

/** 查看指定用户的原始统计值，可按应用与统计项筛选。 */
export function getUserStatValues(
  userID: number,
  filters: Omit<StatValuesQuery, "userID" | "query"> = {},
): Promise<UserStatValuesResponse> {
  return request<UserStatValuesResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/stats/values/${userID}`,
    params: statValueParams(filters),
  });
}
