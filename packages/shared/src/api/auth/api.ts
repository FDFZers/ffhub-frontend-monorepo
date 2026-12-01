import type { School, UserType } from "../user/types.ts";
import type { BannedResponse, RegisteredTokenClaims, TwoFactorMethod } from "./types.ts";

import { request } from "../api.ts";
import { API_STUDENT_ID, API_STUDENT_ID_INTERNAL } from "../types.ts";

export interface LoginInitRequest {
  username: string;
  password: string;
  is_temporary?: boolean;
  altcha_payload: string;
}

/** 正常创建登录会话的响应。 */
export interface LoginInitSessionResponse {
  banned?: false;
  session_id: string;
  "2fa": TwoFactorMethod[];
  passed: boolean;
}

export type LoginInitResponse = LoginInitSessionResponse | BannedResponse;

export function loginInit(req: LoginInitRequest): Promise<LoginInitResponse> {
  return request<LoginInitResponse>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/login/init",
    withToken: false,
    data: req,
  });
}

/**
 * 完成登录。
 * 管理员重置密码后，首次调用会返回 password_reset_required 错误，
 * 此时需携带用户设置的新密码再次调用。
 */
export async function loginFinalize(sessionID: string, password?: string): Promise<void> {
  await request({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/login/finalize",
    withToken: false,
    data: password === undefined ? { session_id: sessionID } : { session_id: sessionID, password },
  });
}

export async function verifyEmailInit(sessionID: string): Promise<void> {
  await request({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/verify/email/init",
    withToken: false,
    data: { session_id: sessionID },
  });
}

export async function verifyEmail(sessionID: string, code: string): Promise<void> {
  await request({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/verify/email/verify",
    withToken: false,
    data: { session_id: sessionID, code },
  });
}

export async function verifyTOTP(sessionID: string, code: string): Promise<void> {
  await request({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/verify/totp",
    withToken: false,
    data: { session_id: sessionID, code },
  });
}

export interface VerifyQQInitResponse {
  /**
   * 验证码由服务端生成，用户需使用绑定的 QQ 私信发送给机器人。
   * 该接口是幂等的：重复调用会返回同一验证码。
   */
  code?: string;
}

export function verifyQQInit(sessionID: string): Promise<VerifyQQInitResponse> {
  return request<VerifyQQInitResponse>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/verify/qq/init",
    withToken: false,
    data: { session_id: sessionID },
  });
}

export async function verifyQQ(sessionID: string, code: string): Promise<void> {
  await request({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/verify/qq/verify",
    withToken: false,
    data: { session_id: sessionID, code },
  });
}

export interface StepUpInitResponse {
  session_id: string;
  "2fa": TwoFactorMethod[];
  passed: boolean;
}

/** 为敏感操作发起提权：服务端会强制启用全部已绑定的二次验证方式。 */
export function stepUpInit(): Promise<StepUpInitResponse> {
  return request<StepUpInitResponse>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/stepup/init",
  });
}

/** 二次验证通过后签发短时效提权令牌（写入 HttpOnly Cookie）。 */
export async function stepUpFinalize(sessionID: string): Promise<void> {
  await request({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/stepup/finalize",
    data: { session_id: sessionID },
  });
}

export interface PasswordResetInitResponse {
  session_id: string;
  "2fa": TwoFactorMethod[];
}

export function passwordResetInitEmail(
  email: string,
  altchaPayload: string,
): Promise<PasswordResetInitResponse> {
  return request<PasswordResetInitResponse>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/password_reset/init/email",
    withToken: false,
    data: { email, altcha_payload: altchaPayload },
  });
}

export function passwordResetInitQQ(
  qq: string,
  altchaPayload: string,
): Promise<PasswordResetInitResponse> {
  return request<PasswordResetInitResponse>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/password_reset/init/qq",
    withToken: false,
    data: { qq, altcha_payload: altchaPayload },
  });
}

export async function passwordResetFinalize(sessionID: string, password: string): Promise<void> {
  await request({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/password_reset/finalize",
    withToken: false,
    data: { session_id: sessionID, password },
  });
}

export async function logout(): Promise<void> {
  await request({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/logout",
    withToken: false,
  });
}

export interface RegisterRequest {
  username: string;
  nickname?: string;
  type: UserType;
  student_num?: string;
  real_name: string;
  school: School;
  password: string;
  proof_image: File;
  altcha_payload: string;
}

export interface RegisterResponse {
  id: string;
}

export async function register(req: RegisterRequest): Promise<string> {
  const form = new FormData();
  form.append("username", req.username);
  if (req.nickname !== undefined) form.append("nickname", req.nickname);
  form.append("type", req.type);
  if (req.student_num !== undefined) {
    form.append("student_num", req.student_num);
  }
  form.append("real_name", req.real_name);
  form.append("school", req.school);
  form.append("password", req.password);
  form.append("altcha_payload", req.altcha_payload);
  form.append("proof_image", req.proof_image);

  return (
    await request<RegisterResponse>({
      method: "POST",
      baseURL: API_STUDENT_ID_INTERNAL,
      url: "/auth/register",
      withToken: false,
      data: form,
    })
  ).id;
}

export type RefreshSessionResponse = BannedResponse | { banned: false };
export async function refreshSession(): Promise<RefreshSessionResponse> {
  return await request<RefreshSessionResponse>({
    method: "POST",
    baseURL: API_STUDENT_ID_INTERNAL,
    url: "/auth/refresh",
    withToken: false,
    skipRefresh: true,
  });
}

/**
 * 取当前访问令牌的可读声明。
 * 访问令牌过期（401）时由 axios 拦截器用 session_token 刷新并自动重试；
 * 刷新失败后抛出的 401 表示确实没有有效会话。
 */
export async function getClaims(): Promise<RegisteredTokenClaims> {
  return await request<RegisteredTokenClaims>({
    method: "GET",
    baseURL: API_STUDENT_ID,
    url: "/auth/claims",
    refreshWithoutToken: true,
  });
}
