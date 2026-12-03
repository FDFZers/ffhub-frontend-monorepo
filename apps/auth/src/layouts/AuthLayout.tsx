import type { VersionResponse } from "@repo/shared/api/misc/api.ts";

import { Card, Typography } from "@heroui/react";
import { getVersion } from "@repo/shared/api/misc/api.ts";
import DynamicDiv from "@repo/shared/components/DynamicDiv.tsx";
import { useUserStore } from "@repo/shared/stores/user.ts";
import { useEffect, useState } from "react";
import { Outlet } from "react-router";

function readFrontendCommit(): string {
  return document.querySelector<HTMLMetaElement>('meta[name="app-commit"]')?.content ?? "";
}

function shortCommit(commit: string | null | undefined): string {
  const value = commit?.trim();
  return value ? value.slice(0, 8) : "未知";
}

function AuthFooter() {
  const [frontendCommit] = useState(() => (import.meta.env.DEV ? "dev" : readFrontendCommit()));
  const [backend, setBackend] = useState<VersionResponse | null>(null);
  const [backendFailed, setBackendFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getVersion()
      .then((version) => {
        if (!cancelled) setBackend(version);
      })
      .catch(() => {
        if (!cancelled) setBackendFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const backendCommit = backend ? shortCommit(backend.commit) : backendFailed ? "未知" : "…";
  const backendTitle = backend
    ? `${backend.commit}\n构建时间：${backend.build_time}`
    : backendFailed
      ? "后端版本获取失败"
      : "正在获取后端版本";

  return (
    <div className="text-muted mt-4 flex flex-col items-center gap-1 text-center text-xs sm:mt-6">
      <p className="font-mono">
        Frontend <span title={frontendCommit || "未知"}>{shortCommit(frontendCommit)}</span>
        <span aria-hidden="true" className="mx-1">
          ·
        </span>
        Backend <span title={backendTitle}>{backendCommit}</span>
      </p>
      <p>复旦附中数字资源站 · FFHub</p>
    </div>
  );
}

function AuthLayout() {
  const status = useUserStore((state) => state.status);

  // 封禁 / 服务不可用页本身是全屏布局，不能再嵌进登录卡片的 AuthLayout 里。
  if (status === "banned" || status === "unavailable") return <Outlet />;

  return (
    <div className="flex h-full w-full flex-col items-center justify-evenly md:justify-center">
      <div className="mb-8 flex items-center justify-center gap-4">
        <img src="/assets/images/fdfz.png" alt="" className="size-17" />
        <div>
          <Typography type="h2" className="m-0">
            复旦附中学生 ID
          </Typography>
          <Typography color="muted" type="h4" className="m-0">
            FDFZ Student ID
          </Typography>
        </div>
      </div>
      <Card className="max-w-[calc(100%-2rem)]">
        <DynamicDiv>
          <Outlet />
        </DynamicDiv>
      </Card>

      <AuthFooter />
    </div>
  );
}

export default AuthLayout;
