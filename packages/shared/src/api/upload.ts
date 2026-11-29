import { ApiError } from "./types.ts";

/** 与 student-id 的图片白名单一致；只有这些类型才尝试按 SHA-512 复用。 */
export const reusableImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

/** 与 student-id 的图片上传上限一致，超过上限直接走上传路径让服务端拒绝。 */
export const maxImageUploadBytes = 5 * 1024 * 1024;

/**
 * 计算文件的 SHA-512 十六进制摘要。
 * 非安全上下文或旧浏览器没有 WebCrypto 时返回 null，调用方应回退到直接上传。
 */
export async function sha512Hex(file: File): Promise<string | null> {
  if (!globalThis.crypto?.subtle) return null;

  try {
    const digest = await crypto.subtle.digest("SHA-512", await file.arrayBuffer());
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join(
      "",
    );
  } catch {
    return null;
  }
}

/** 复用探测失败时是否应回退到上传文件：内容不存在，或声明类型与内容不一致。 */
export function shouldFallbackToUpload(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === "upload_required" || error.code === "unsupported_media_type")
  );
}
