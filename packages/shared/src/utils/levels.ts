import type { LevelThreshold, LevelsResponse } from "../api/experience/types.ts";

import { getLevels } from "../api/experience/api.ts";

let levelsPromise: Promise<LevelsResponse> | null = null;

/** 等级表对所有用户相同，进程内只拉取一次；失败后下次重试。 */
export function loadLevels(): Promise<LevelsResponse> {
  levelsPromise ??= getLevels().catch((error: unknown) => {
    levelsPromise = null;
    throw error;
  });
  return levelsPromise;
}

export interface LevelProgress {
  /** 当前等级的累计门槛。 */
  current: LevelThreshold | null;
  /** 下一级门槛；满级时为 null。 */
  next: LevelThreshold | null;
  /** 当前等级内已获得的经验。 */
  gained: number;
  /** 当前等级到下一级的总跨度。 */
  span: number;
  /** 0–1 的进度比例。 */
  ratio: number;
  /** 距离下一级还需要的经验。 */
  remaining: number;
}

/** 按累计门槛计算当前等级内的进度。 */
export function computeLevelProgress(
  level: number,
  experience: number,
  levels: LevelThreshold[],
): LevelProgress {
  const current = levels.find((item) => item.level === level) ?? null;
  const next = levels.find((item) => item.level === level + 1) ?? null;
  if (!next) {
    return { current, next: null, gained: 0, span: 0, ratio: 1, remaining: 0 };
  }

  const base = current?.threshold ?? 0;
  const span = Math.max(1, next.threshold - base);
  const gained = Math.max(0, experience - base);
  return {
    current,
    next,
    gained,
    span,
    ratio: Math.min(1, gained / span),
    remaining: Math.max(0, next.threshold - experience),
  };
}
