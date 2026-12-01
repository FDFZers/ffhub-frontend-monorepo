import type {
  ExperienceLogsResponse,
  ExperienceSetResult,
  LevelInfo,
  LevelsResponse,
} from "./types.ts";

import { request } from "../api.ts";
import { API_STUDENT_ID, API_STUDENT_ID_INTERNAL } from "../types.ts";

// ---------------------------------------------------------------------------
// 等级与经验
// ---------------------------------------------------------------------------

/** 等级表，供前端渲染进度与等级说明；无需登录。 */
export function getLevels(): Promise<LevelsResponse> {
  return request<LevelsResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: "/experience/levels",
  });
}

/** 自己的等级与总经验（需要 user.experience.info.read）。 */
export function getMyExperience(): Promise<LevelInfo> {
  return request<LevelInfo>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: "/experience/info",
  });
}

/** 指定用户的等级与总经验（需要 users.experience.info.read）。 */
export function getUserExperience(userID: number): Promise<LevelInfo> {
  return request<LevelInfo>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/experience/info/${userID}`,
  });
}

/**
 * 经验变动记录；userID 省略时读取自己。
 * 自己读取需要 user.experience.log.read，读取他人需要 users.experience.log.read。
 */
export function getExperienceLogs(
  userID?: number,
  options: { limit?: number; offset?: number } = {},
): Promise<ExperienceLogsResponse> {
  const { limit = 20, offset = 0 } = options;
  return request<ExperienceLogsResponse>({
    method: "GET",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: userID === undefined ? "/experience/logs" : `/experience/logs/${userID}`,
    params: { limit, offset },
  });
}

/**
 * 管理员把指定用户的总经验设置为 experience，并记录变动原因。
 * 需要 users.experience.write；经验未变化时不写记录、不发通知，delta 为 0。
 */
export function setUserExperience(
  userID: number,
  experience: number,
  reason: string,
): Promise<ExperienceSetResult> {
  return request<ExperienceSetResult>({
    method: "PUT",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: `/experience/${userID}`,
    data: { experience, reason },
  });
}
