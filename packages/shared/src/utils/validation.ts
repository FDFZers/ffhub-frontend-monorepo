/**
 * 与 fdfz-student-id 后端 `internal/validation` 保持一致的表单校验规则。
 * 后端会在接口层再次校验，这里的规则只用于提前反馈，避免用户提交后才看到错误。
 */

/** 按字符（码点）计数，与后端 utf8.RuneCountInString 一致。 */
export function charLength(value: string): number {
  return Array.from(value).length;
}

/** 按字符（码点）计算昵称等字段长度，避免 emoji 被 UTF-16 长度误判。 */
export function nicknameLength(value: string): number {
  return charLength(value);
}

/** PostgreSQL 的 text 无法存储 NUL，后端所有文本字段都会提前拒绝。 */
function containsNUL(value: string): boolean {
  return value.includes("\0");
}

/** 后端各字段的长度上限（internal/validation/validation.go）。 */
export const MAX_APP_REDIRECT_URIS = 10;
export const MAX_APP_REQUESTED_PERMS = 100;
export const MAX_APP_URL_LENGTH = 512;
export const MAX_APP_NAME_LENGTH = 128;
export const MAX_APP_DESCRIPTION_LENGTH = 2048;
export const MAX_PERMISSION_LENGTH = 128;
export const MAX_REVIEW_COMMENT_LENGTH = 1024;
export const MAX_STAT_NAME_LENGTH = 64;
export const MAX_STAT_DESCRIPTION_LENGTH = 512;
export const MAX_STAT_UNIT_LENGTH = 16;
export const MAX_USER_REMARK_LENGTH = 32;
export const MAX_EXPERIENCE_REASON_LENGTH = 128;

// ---------------------------------------------------------------------------
// 用户名
// ---------------------------------------------------------------------------

const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{4,32}$/;

/** 用户名：4-32 位字母、数字、下划线或连字符。 */
export function isValidUsername(value: string): boolean {
  return USERNAME_PATTERN.test(value);
}

/** 新用户名：基础规则之外，后端还要求至少包含一个字母或数字。 */
export function isValidNewUsername(value: string): boolean {
  return isValidUsername(value) && /[a-zA-Z0-9]/.test(value);
}

/** 后端禁止在用户名中出现的保留词；按非字母字符分词后整词匹配，大小写不敏感。 */
const RESERVED_USERNAME_WORDS = new Set([
  "master",
  "admin",
  "administrator",
  "superadmin",
  "sysadmin",
  "operator",
  "staff",
  "official",
  "system",
  "root",
  "fdfz",
  "ffhub",
  "fdfzers",
  "fdfzadmin",
  "ffhubadmin",
  "studentid",
  "teacher",
  "student",
  "support",
  "service",
  "help",
  "moderator",
  "webmaster",
  "security",
  "manager",
]);

/** 用户名是否包含系统保留词（admin1、fdfz_alice 会被拦截，adminfan、fdfzfan 不会）。 */
export function isReservedUsername(value: string): boolean {
  return value
    .toLowerCase()
    .split(/[^a-z]+/)
    .some((word) => word !== "" && RESERVED_USERNAME_WORDS.has(word));
}

// ---------------------------------------------------------------------------
// 密码
// ---------------------------------------------------------------------------

/** 密码：8-32 位，至少包含大写字母、小写字母和数字，允许常见符号。 */
export function isValidPassword(value: string): boolean {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?\x60~]{8,32}$/.test(
    value,
  );
}

// ---------------------------------------------------------------------------
// 资料
// ---------------------------------------------------------------------------

/**
 * 昵称：1-32 个字符，内容不限。
 * 与后端 `\A.{1,32}\z` 一致：`.` 不匹配换行 `\n`（但会匹配 `\r`），另外拒绝 NUL。
 */
export function isValidNickname(value: string): boolean {
  const length = charLength(value);
  return length >= 1 && length <= 32 && !containsNUL(value) && !value.includes("\n");
}

/** 真实姓名：1-4 个汉字，允许间隔号「·」。 */
export function isValidRealName(value: string): boolean {
  return /^[\u4e00-\u9fff\u00b7]{1,4}$/.test(value);
}

/** 学号：8 位数字，或 6 位数字 + 0 + 2 位数字（共 9 位），与学校无关。 */
export function isValidStudentNum(value: string): boolean {
  return /^(?:\d{8}|\d{6}0\d{2})$/.test(value);
}

/** 个性签名：最长 128 个字符，允许为空，不允许 NUL。 */
export function isValidSignature(value: string): boolean {
  return !containsNUL(value) && charLength(value) <= 128;
}

/** 个人简介：最长 2048 个字符，允许为空，不允许 NUL。 */
export function isValidBio(value: string): boolean {
  return !containsNUL(value) && charLength(value) <= 2048;
}

/** 用户备注名称：先 trim，非空、最多 32 个字符、不允许 NUL 与换行（同昵称规则）。 */
export function isValidUserRemark(value: string): boolean {
  const remark = value.trim();
  if (remark === "" || containsNUL(value) || value.includes("\n")) return false;
  return charLength(remark) <= MAX_USER_REMARK_LENGTH;
}

// ---------------------------------------------------------------------------
// 账号绑定与验证码
// ---------------------------------------------------------------------------

/** 与后端一致的宽松 RFC 5322 子集，并限制总长 254。 */
const EMAIL_PATTERN =
  /^(?=[\s\S]{1,254}$)([!#-'*+/-9=?A-Z^-~-]+(\.[!#-'*+/-9=?A-Z^-~-]+)*|"(\[\]!#-[^-~ \t]|(\\[\t -~]))+")@([!#-'*+/-9=?A-Z^-~-]+(\.[!#-'*+/-9=?A-Z^-~-]+)*|\[[\t -Z^-~]*])$/;

/** 禁止使用的邮箱域名（校内域名不允许作为联系方式），子域名同样拒绝。 */
const EMAIL_BLOCKED_DOMAINS = ["fdfz.top"];

/** 取邮箱域名：带引号的 local-part 可能包含 '@'，因此按最后一个 '@' 切分。 */
function emailDomain(value: string): string {
  const at = value.lastIndexOf("@");
  if (at < 0) return "";
  return value
    .slice(at + 1)
    .trim()
    .toLowerCase()
    .replace(/\.$/, "");
}

/** 邮箱：后端同款格式校验，并拒绝 fdfz.top 及其子域名。 */
export function isValidEmail(value: string): boolean {
  if (!value || !EMAIL_PATTERN.test(value)) return false;

  const domain = emailDomain(value);
  return !EMAIL_BLOCKED_DOMAINS.some(
    (blocked) => domain === blocked || domain.endsWith(`.${blocked}`),
  );
}

/** QQ 号：5-12 位、非 0 开头的数字。 */
export function isValidQQ(value: string): boolean {
  return /^[1-9]\d{4,11}$/.test(value);
}

/** TOTP 验证码：6 位数字。 */
export function isValidTOTPCode(value: string): boolean {
  return /^\d{6}$/.test(value);
}

/**
 * 注册申请 ID：后端用 uuid.Parse 解析，接受标准 36 位、32 位十六进制、
 * urn:uuid: 前缀与花括号等多种写法，不限 UUID 版本。
 */
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UUID_HEX_PATTERN = /^[0-9a-f]{32}$/i;
const UUID_URN_PATTERN = /^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UUID_BRACED_PATTERN = /^\{[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\}$/i;

export function isValidRegisterRequestID(value: string): boolean {
  return (
    UUID_PATTERN.test(value) ||
    UUID_HEX_PATTERN.test(value) ||
    UUID_URN_PATTERN.test(value) ||
    UUID_BRACED_PATTERN.test(value)
  );
}

// ---------------------------------------------------------------------------
// 经验、封禁与审核
// ---------------------------------------------------------------------------

/** 经验变动原因：后端会先折叠空白，要求非空、最长 128 个字符、不允许 NUL。 */
export function isValidExperienceReason(value: string): boolean {
  if (containsNUL(value)) return false;
  const reason = value.trim().replace(/\s+/g, " ");
  return reason !== "" && charLength(reason) <= MAX_EXPERIENCE_REASON_LENGTH;
}

/** 封禁原因：非空白、最长 256 个字符、不允许 NUL。 */
export function isValidBanReason(value: string): boolean {
  return value.trim() !== "" && !containsNUL(value) && charLength(value) <= 256;
}

/** 注册申请审核意见：允许为空、最长 1024 个字符、不允许 NUL。 */
export function isValidReviewComment(value: string): boolean {
  return !containsNUL(value) && charLength(value) <= MAX_REVIEW_COMMENT_LENGTH;
}

// ---------------------------------------------------------------------------
// 应用
// ---------------------------------------------------------------------------

/** 应用命名空间：小写字母开头，总长 2-32 位，可含小写字母、数字、下划线、连字符。 */
export function isValidAppNamespace(value: string): boolean {
  return /^[a-z][a-z0-9_-]{1,31}$/.test(value);
}

/** 应用名称：非空白、最长 128 个字符、不允许 NUL。 */
export function isValidAppName(value: string): boolean {
  return value.trim() !== "" && !containsNUL(value) && charLength(value) <= MAX_APP_NAME_LENGTH;
}

/** 应用描述：允许为空、最长 2048 个字符、不允许 NUL。 */
export function isValidAppDescription(value: string): boolean {
  return !containsNUL(value) && charLength(value) <= MAX_APP_DESCRIPTION_LENGTH;
}

/** 应用主页/回调地址：http(s)、有主机名、不超过 512 字符、不允许 userinfo 与 fragment。 */
export function isValidAppURL(value: string): boolean {
  if (!value || containsNUL(value) || charLength(value) > MAX_APP_URL_LENGTH) return false;
  // 与 Go 的 url.Parse 对齐：必须以 http(s):// 开头（不接受前导空白），authority 不能为空。
  if (!/^https?:\/\//i.test(value)) return false;

  const authority = /^https?:\/\/([^/?#]*)/i.exec(value)?.[1] ?? "";
  if (authority === "" || authority.includes("@") || authority.startsWith(":")) return false;

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }

  return (
    (parsed.protocol === "http:" || parsed.protocol === "https:") &&
    parsed.hostname !== "" &&
    parsed.username === "" &&
    parsed.password === "" &&
    parsed.hash === ""
  );
}

/** 应用主页地址：允许留空，填写时同回调地址规则。 */
export function isValidAppHomepageURL(value: string): boolean {
  return value === "" || isValidAppURL(value);
}

/** 回调地址列表：最多 10 个，每个都必须合法。 */
export function isValidAppRedirectURIs(values: string[]): boolean {
  return values.length <= MAX_APP_REDIRECT_URIS && values.every((value) => isValidAppURL(value));
}

// ---------------------------------------------------------------------------
// 统计项
// ---------------------------------------------------------------------------

/** 统计项 key：小写字母开头，2-32 位小写字母、数字或下划线。 */
export function isValidStatKey(value: string): boolean {
  return !containsNUL(value) && /^[a-z][a-z0-9_]{1,31}$/.test(value);
}

/** 统计项名称：非空白、最长 64 个字符、不允许 NUL。 */
export function isValidStatName(value: string): boolean {
  return value.trim() !== "" && !containsNUL(value) && charLength(value) <= MAX_STAT_NAME_LENGTH;
}

/** 统计项描述：允许为空、最长 512 个字符、不允许 NUL。 */
export function isValidStatDescription(value: string): boolean {
  return !containsNUL(value) && charLength(value) <= MAX_STAT_DESCRIPTION_LENGTH;
}

/** 统计项图标：Lucide 图标名（小写字母/数字，连字符分隔），允许为空。 */
export function isValidStatIcon(value: string): boolean {
  return value === "" || (!containsNUL(value) && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value));
}

/** 统计项单位：允许为空、最长 16 个字符、不允许 NUL。 */
export function isValidStatUnit(value: string): boolean {
  return !containsNUL(value) && charLength(value) <= MAX_STAT_UNIT_LENGTH;
}

/** 统计值展示小数位：0-6 的整数。 */
export function isValidStatDecimals(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 6;
}

// ---------------------------------------------------------------------------
// 权限与用户组
// ---------------------------------------------------------------------------

/** 权限值（不含命名空间）：非空、最长 96 个字符、不允许 NUL。 */
export function isValidPermissionValue(value: string): boolean {
  return value !== "" && !containsNUL(value) && charLength(value) <= 96;
}

/** 权限描述：允许为空、最长 256 个字符、不允许 NUL。 */
export function isValidPermissionDescription(value: string): boolean {
  return !containsNUL(value) && charLength(value) <= 256;
}

/** 用户组名称：非空、最长 128 个字符、不允许 NUL。 */
export function isValidUserGroupName(value: string): boolean {
  return value !== "" && !containsNUL(value) && charLength(value) <= 128;
}

/** 用户组备注：允许为空、最长 256 个字符、不允许 NUL。 */
export function isValidUserGroupNote(value: string): boolean {
  return !containsNUL(value) && charLength(value) <= 256;
}

/** 授权备注：允许为空、最长 256 个字符、不允许 NUL。 */
export function isValidGrantNote(value: string): boolean {
  return !containsNUL(value) && charLength(value) <= 256;
}
