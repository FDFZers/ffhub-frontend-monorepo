import type { DateString } from "../../utils/types.ts";

/** 通知来源：管理员手动发送或第三方应用发送。 */
export type NotificationSource = "admin" | "app";

/**
 * 站内通知，对应后端 handler/notification 的 selfNotification。
 * 接收方只看得到来源展示名，看不到管理员发送者 ID。
 */
export interface NotificationItem {
  id: number;
  user_id: number;
  source: NotificationSource;
  /** 来源展示名：管理员或应用名称。 */
  source_name: string;
  app_id: number | null;
  app_name?: string;
  app_namespace?: string;
  /** Lucide 图标名（kebab-case），缺省为 bell。 */
  icon: string;
  title: string;
  /** Markdown 正文。 */
  content: string;
  /** 结构化附加信息，恒为对象。 */
  ext: Record<string, unknown>;
  read_at: DateString | null;
  created_at: DateString;
}

export interface NotificationListResponse {
  /** 符合条件的通知总数（受 unread 过滤影响）。 */
  count: number;
  /** 当前账号全部未读数，不受 unread 过滤影响。 */
  unread: number;
  data: NotificationItem[];
}

export interface NotificationListOptions {
  limit?: number;
  offset?: number;
  /** 只看未读通知。 */
  unread?: boolean;
}

export interface MarkAllNotificationsReadResponse {
  count: number;
}

// ---------------------------------------------------------------------------
// 管理端：统一发送与全量搜索
// ---------------------------------------------------------------------------

/** 通知投递渠道：站内、邮件、QQ 私聊。 */
export type NotificationChannel = "inapp" | "email" | "qq";

export interface SendNotificationRequest {
  /** 接收用户 ID；仅发邮件/QQ 时可省略。 */
  user_id?: number;
  /** 覆盖用户绑定邮箱；留空使用当前绑定。 */
  email?: string;
  /** 覆盖用户绑定 QQ；留空使用当前绑定。 */
  qq?: string;
  /** 缺省只发站内通知。 */
  channels?: NotificationChannel[];
  /** 来源应用 ID；为 0 或省略时来源记为当前管理员。 */
  app_id?: number;
  /** Lucide 图标名，缺省 bell。 */
  icon?: string;
  title: string;
  /** 通知摘要，供邮件与列表预览使用。 */
  desc?: string;
  /** Markdown 正文。 */
  content: string;
  ext?: Record<string, unknown>;
}

export interface SendNotificationResponse {
  /** 仅站内渠道会生成通知记录。 */
  notification_id: number | null;
  /** 实际投递的渠道。 */
  channels: NotificationChannel[];
  /** 请求了但未实际投递的渠道。 */
  skipped: NotificationChannel[];
}

/** 管理端可见的站内通知，对应后端 model.Notification。 */
export interface AdminNotification {
  id: number;
  user_id: number;
  recipient_username: string;
  recipient_nickname: string | null;
  /** 来源应用；管理员发送时为 null。 */
  app_id: number | null;
  app_name: string;
  app_namespace: string;
  /** 来源管理员；应用发送时为 null。 */
  sender_user_id: number | null;
  sender_username: string;
  sender_nickname: string | null;
  icon: string;
  title: string;
  /** Markdown 正文。 */
  content: string;
  ext: Record<string, unknown> | null;
  read_at: DateString | null;
  created_at: DateString;
}

// ---------------------------------------------------------------------------
// 即时通知：读取即消费，只用于前端弹出提醒
// ---------------------------------------------------------------------------

/** 即时通知；只有标题与摘要，没有 Markdown 正文。 */
export interface InstantNotification {
  id: number;
  source: NotificationSource;
  source_name: string;
  app_id: number | null;
  app_name?: string;
  app_namespace?: string;
  icon: string;
  title: string;
  desc: string;
  ext: Record<string, unknown>;
  created_at: DateString;
}

export interface InstantNotificationListResponse {
  count: number;
  data: InstantNotification[];
}
