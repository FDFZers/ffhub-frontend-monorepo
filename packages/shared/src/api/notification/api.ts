import type { SearchInfo, SearchRequest, SearchResponse } from "../search/types.ts";
import type {
  AdminNotification,
  InstantNotificationListResponse,
  MarkAllNotificationsReadResponse,
  NotificationItem,
  NotificationListOptions,
  NotificationListResponse,
  SendNotificationRequest,
  SendNotificationResponse,
} from "./types.ts";

import { request } from "../api.ts";
import { API_STUDENT_ID, API_STUDENT_ID_INTERNAL } from "../types.ts";

// ---------------------------------------------------------------------------
// 站内通知（需要 notification.read / notification.write 权限）
// ---------------------------------------------------------------------------

/** 分页查询当前账号的站内通知，响应同时返回全部未读数。 */
export function listNotifications(
  options: NotificationListOptions = {},
): Promise<NotificationListResponse> {
  const { limit = 20, offset = 0, unread = false } = options;
  return request<NotificationListResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: "/notifications",
    params: { limit, offset, ...(unread ? { unread: true } : {}) },
  });
}

/** 查询当前账号的一条通知；他人的通知按不存在处理。 */
export function getNotification(id: number): Promise<NotificationItem> {
  return request<NotificationItem>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: `/notifications/${id}`,
  });
}

/** 标记单条通知已读（幂等）。 */
export async function markNotificationRead(id: number): Promise<void> {
  await request({
    method: "PUT",
    baseURL: API_STUDENT_ID,
    url: `/notifications/${id}/read`,
  });
}

/** 标记全部通知已读，返回本次影响的条数。 */
export function markAllNotificationsRead(): Promise<MarkAllNotificationsReadResponse> {
  return request<MarkAllNotificationsReadResponse>({
    method: "PUT",
    baseURL: API_STUDENT_ID,
    url: "/notifications/read-all",
  });
}

/** 取走当前用户全部待展示的即时通知；读取即消费，不会进入收件箱。 */
export function getInstantNotifications(): Promise<InstantNotificationListResponse> {
  return request<InstantNotificationListResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: "/notifications/instant",
  });
}

/** 删除单条通知。 */
export async function deleteNotification(id: number): Promise<void> {
  await request({
    method: "DELETE",
    baseURL: API_STUDENT_ID,
    url: `/notifications/${id}`,
  });
}

// ---------------------------------------------------------------------------
// 管理端（需要 notifications.send / notifications.read 权限）
// ---------------------------------------------------------------------------

/** 以管理员或指定应用的身份向用户发送通知，可同时投递多个渠道。 */
export function sendNotification(body: SendNotificationRequest): Promise<SendNotificationResponse> {
  return request<SendNotificationResponse>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/notifications/send",
    data: body,
  });
}

/** 站内通知的全局搜索字段与排序信息。 */
export function getNotificationSearchInfo(): Promise<SearchInfo> {
  return request<SearchInfo>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/notifications/search/info",
  });
}

/** 搜索全部用户的站内通知。 */
export function searchNotifications(
  body: SearchRequest,
): Promise<SearchResponse<AdminNotification>> {
  return request<SearchResponse<AdminNotification>>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/notifications/search/query",
    data: body,
  });
}
