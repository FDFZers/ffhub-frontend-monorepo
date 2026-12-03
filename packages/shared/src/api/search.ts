/** 与 backend internal/service/search/model.go 对应的搜索请求/响应类型。 */

export type MatchMethod = "contains" | "exact" | "prefix" | "suffix" | "fuzzy" | "regex";
export type SortOrder = "asc" | "desc";

export interface SearchInfo {
  fields: string[];
  match_methods: MatchMethod[];
  sortable_fields: string[];
  tags: Record<string, string[]>;
}

export interface SearchTagSelection {
  include?: string[];
  exclude?: string[];
}

/** 指定单个字段的查询条件；多条之间、以及与总 query 之间都是 AND。 */
export interface SearchFieldQuery {
  field: string;
  query: string;
  /** 缺省沿用顶层 match_method。 */
  match_method?: MatchMethod;
  /** 缺省沿用顶层 case_sensitive。 */
  case_sensitive?: boolean;
}

export interface SearchRequest {
  query?: string;
  limit?: number;
  offset?: number;
  fields?: string[];
  /** 按字段指定的查询条件，与总 query 使用 AND 组合。 */
  field_queries?: SearchFieldQuery[];
  sort_by?: string;
  sort_order?: SortOrder;
  match_method?: MatchMethod;
  case_sensitive?: boolean;
  tags?: Record<string, SearchTagSelection>;
}

export interface SearchResponse<T> {
  count: number;
  data: T[];
}
