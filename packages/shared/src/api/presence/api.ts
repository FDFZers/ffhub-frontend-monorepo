import type { PresenceQueryResponse, PresenceResponse } from "./types.ts";

import { request } from "../api.ts";
import { API_STUDENT_ID, API_STUDENT_ID_INTERNAL } from "../types.ts";

// ---------------------------------------------------------------------------
// 在线状态
// ---------------------------------------------------------------------------

/** 上报一次在线心跳；后端不要求额外权限，仅识别当前令牌的账号。 */
export async function sendPresenceHeartbeat(): Promise<void> {
  await request({
    method: "POST",
    baseURL: API_STUDENT_ID,
    url: "/presence/heartbeat",
    withToken: true,
  });
}

/** 查询自己的在线状态与登录天数；v1 只保留自己的在线状态。 */
export function getMyPresence(): Promise<PresenceResponse> {
  return request<PresenceResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: "/presence",
  });
}

/** 查询指定用户的在线状态；不可见时后端返回 403。 */
export function getUserPresence(userID: number): Promise<PresenceResponse> {
  return request<PresenceResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/presence/${userID}`,
  });
}

/** 批量查询在线状态，单次最多 100 个用户；不可见的用户不会出现在结果里。 */
export function queryPresences(userIDs: number[]): Promise<PresenceQueryResponse> {
  return request<PresenceQueryResponse>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/presence/query",
    data: { user_ids: userIDs },
  });
}
