import type { DateString } from "../../utils/types.ts";

/** 连续登录天数与本年度登录天数，按北京时间自然日计算。 */
export interface LoginStreak {
  /** 当前连续登录天数；最近一次登录早于昨天时为 0。 */
  current_days: number;
  /** 本年度登录天数；最近一次登录不在今年时为 0。 */
  annual_days: number;
  /** 最近一次登录日期（YYYY-MM-DD）。 */
  last_login_on: string | null;
}

/** 用户在线状态，对应后端 service/presence 的 View。 */
export interface UserPresence {
  /** 批量查询与单用户查询时返回；自己查询时可省略。 */
  user_id?: number;
  online: boolean;
  last_seen_at: DateString | null;
  /** 最近一次心跳来源应用 ID；核心应用为 1。 */
  last_seen_app_id: number | null;
  /** 登录天数；读取失败时后端省略。 */
  login_streak?: LoginStreak | null;
}

/** 计算 online 的阈值，后端下发以避免客户端硬编码。 */
export interface PresenceTiming {
  online_threshold_seconds: number;
  /** 建议的心跳间隔，前端应按该值上报。 */
  heartbeat_interval_seconds: number;
  server_time: DateString;
}

export interface PresenceResponse extends PresenceTiming {
  presence: UserPresence;
}

export interface PresenceQueryResponse extends PresenceTiming {
  users: UserPresence[];
}
