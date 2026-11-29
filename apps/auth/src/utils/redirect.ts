/** 登录成功后回到 ?redirect= 指定的白名单地址；解析逻辑由共享 router 统一维护。 */
export { resolveAppRedirect as resolvePostLoginURL } from "@repo/shared/router/redirect.ts";
