import type { DateString } from "../../utils/types.ts";

/** 一个等级的经验门槛（累计经验）。 */
export interface LevelThreshold {
  level: number;
  /** 达到该等级所需的总经验。 */
  threshold: number;
}

/** 等级表：max_level 为上限，levels 按等级升序。 */
export interface LevelsResponse {
  max_level: number;
  levels: LevelThreshold[];
}

/** 用户的等级与总经验。 */
export interface LevelInfo {
  experience: number;
  level: number;
}

/** 一条经验变动记录；app_id 为空表示系统发放（如每日登录）。 */
export interface ExperienceLogEntry {
  id: number;
  /** 本次变动值，正数为增加。 */
  delta: number;
  reason: string;
  app_id: number | null;
  app_name?: string;
  app_namespace?: string;
  /** 执行本次变动的管理员 ID；仅拥有 users.experience.write 的调用方可见。 */
  operator_user_id?: number;
  created_at: DateString;
}

/** 管理员设置经验的结果：最终等级信息与本次实际变动量。 */
export interface ExperienceSetResult extends LevelInfo {
  /** 本次实际变动量；0 表示经验值未变化（不会写入变动记录）。 */
  delta: number;
}

export interface ExperienceLogsResponse {
  count: number;
  logs: ExperienceLogEntry[];
}
