import type { DateString } from "../../utils/types.ts";
import type { Visibility } from "../user/types.ts";

/** 统计值的展示类型，决定前端的格式化方式。 */
export type StatValueType = "integer" | "decimal" | "duration" | "percent";

/** 统计项所属应用的展示摘要。 */
export interface StatApp {
  id: number;
  namespace: string;
  name: string;
  icon_url: string;
}

/** 用户主页统计页中的一条数据。 */
export interface UserStat {
  definition_id: number;
  key: string;
  name: string;
  description: string;
  /** Lucide 图标名或图标 URL，由统计定义提供。 */
  icon: string;
  unit: string;
  value_type: StatValueType;
  decimals: number;

  value: number;
  visibility: Visibility;
  /** 可见性来源：用户自行设置或沿用统计定义默认值。 */
  visibility_source: "user" | "definition";
  user_configurable: boolean;
  allow_pin: boolean;

  /** 仅本人视图返回。 */
  pinned?: boolean;
  /** 仅本人视图返回，0 起始。 */
  pin_position?: number;

  updated_at: DateString;
  app: StatApp;
}

/** 用户统计列表（GET /stats/info[/:id]）。 */
export interface UserStatsResponse {
  user_id: number;
  count: number;
  /** 最多可置顶的数量。 */
  pin_limit: number;
  stats: UserStat[];
}

/** 置顶统计列表（GET /stats/info/sidebar 与置顶相关写操作）。 */
export interface PinnedStatsResponse {
  user_id: number;
  limit: number;
  count: number;
  stats: UserStat[];
}

/** 统计项可见性设置详情（GET /stats/visibilities/:userID/:definitionID）。 */
export interface StatVisibilityInfo {
  user_id: number;
  definition_id: number;
  app_id: number;
  visibility: Visibility;
  source: "user" | "definition";
  /** 统计定义的默认可见性，重置后回到该值。 */
  definition_default: Visibility;
  user_configurable: boolean;
}

/** 设置可见性时的取值：具体级别或恢复定义默认值。 */
export type StatVisibilitySetting = Visibility | "default";

// ---------------------------------------------------------------------------
// 管理端：应用统计定义
// ---------------------------------------------------------------------------

/** 统计项状态：active 参与展示，archived 保留历史值但不再展示。 */
export type StatStatus = "active" | "archived";

/** 统计定义，对应后端 model.StatDefinition。 */
export interface StatDefinition {
  id: number;
  app_id: number;
  /** 应用内稳定标识，创建后不可修改。 */
  key: string;
  name: string;
  description: string;
  /** Lucide 图标名，可为空。 */
  icon: string;
  unit: string;
  value_type: StatValueType;
  /** decimal 的展示小数位。 */
  decimals: number;
  sort_order: number;
  default_visibility: Visibility;
  user_configurable: boolean;
  allow_pin: boolean;
  status: StatStatus;
  created_by: number | null;
  created_at: DateString;
  updated_at: DateString;
  deleted_at: DateString | null;
}

export interface StatDefinitionListResponse {
  count: number;
  definitions: StatDefinition[];
}

export interface CreateStatDefinitionRequest {
  key: string;
  name: string;
  description?: string;
  icon?: string;
  unit?: string;
  value_type?: StatValueType;
  decimals?: number;
  default_visibility?: Visibility;
  user_configurable?: boolean;
  allow_pin?: boolean;
}

/** 未提供的字段保持不变；key 只能与当前值相同（不可修改）。 */
export interface UpdateStatDefinitionRequest {
  key?: string;
  name?: string;
  description?: string;
  icon?: string;
  unit?: string;
  value_type?: StatValueType;
  decimals?: number;
  sort_order?: number;
  default_visibility?: Visibility;
  user_configurable?: boolean;
  allow_pin?: boolean;
  status?: StatStatus;
}

// ---------------------------------------------------------------------------
// 管理端：原始统计值
// ---------------------------------------------------------------------------

/** 原始值所属用户的摘要。 */
export interface StatValueUser {
  id: number;
  username: string;
  nickname: string;
}

/** 管理侧查看原始统计值的一行，对应后端 stats.ValueRow。 */
export interface StatValueRow {
  definition_id: number;
  key: string;
  name: string;
  unit: string;
  value_type: StatValueType;
  decimals: number;
  status: StatStatus;

  value: number;
  /** 最近一次写入的应用；系统写入时为 null。 */
  updated_by_app_id: number | null;
  updated_at: DateString;

  app: StatApp;
  /** 按用户查询时返回。 */
  user?: StatValueUser;
}

/** GET /stats/values 的响应（跨用户）。 */
export interface StatValuesResponse {
  count: number;
  values: StatValueRow[];
}

/** GET /stats/values/:userID 的响应（指定用户）。 */
export interface UserStatValuesResponse extends StatValuesResponse {
  user_id: number;
}
