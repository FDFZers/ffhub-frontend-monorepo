import { SPACE_URL } from "./urls.ts";

/** 登录 / 跳转只允许回到 FFHub 自己的站点，避免 redirect 参数造成开放重定向。 */
function isAllowedRedirect(url: URL): boolean {
  const host = url.hostname;

  if (import.meta.env.DEV) {
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      (host === "ffhub.localhost" || host.endsWith(".ffhub.localhost"))
    );
  }

  return url.protocol === "https:" && (host === "fdfz.top" || host.endsWith(".fdfz.top"));
}

/**
 * 解析 ?redirect= 参数；缺失或不在白名单时回到用户空间。
 * space → auth 会用这个参数带上原始地址，auth 登录成功或已经登录时都应回到该地址，
 * 否则会把用户丢到 space 首页，甚至在接口异常时形成来回跳转。
 */
export function resolveAppRedirect(search: string): string {
  const redirect = new URLSearchParams(search).get("redirect");
  if (!redirect) return SPACE_URL;

  try {
    const url = new URL(redirect);
    return isAllowedRedirect(url) ? url.toString() : SPACE_URL;
  } catch {
    return SPACE_URL;
  }
}
