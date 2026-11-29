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
  created_at: DateString;
}

export interface ExperienceLogsResponse {
  count: number;
  logs: ExperienceLogEntry[];
}
