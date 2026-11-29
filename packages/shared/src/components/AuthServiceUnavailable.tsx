import { Button, Card, Typography } from "@heroui/react";
import { LucideRefreshCw, LucideServerCrash } from "lucide-react";

import type { TokenVerifyError } from "../api/token.ts";

/**
 * 账号服务不可用时的兜底页。
 * 关键点：这里**不能**跳转到登录页——如果 space 和 auth 对「是否已登录」的判断
 * 因为接口故障而不一致，两边互相跳转就会无限循环。
 */
export default function AuthServiceUnavailable({ error }: { error: TokenVerifyError }) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <Card className="w-full max-w-lg">
        <Card.Header>
          <div className="flex items-center gap-3">
            <span className="bg-danger-soft text-danger-soft-foreground flex size-12 shrink-0 items-center justify-center rounded-xl">
              <LucideServerCrash className="size-6" />
            </span>
            <div className="flex min-w-0 flex-col">
              <Card.Title>无法验证登录状态</Card.Title>
              <Card.Description>账号服务暂时不可用。</Card.Description>
            </div>
          </div>
        </Card.Header>
        <Card.Content className="gap-3">
          <Typography type="body-sm" color="muted" className="break-words">
            {error.message}
          </Typography>
          <p>
            请查看
            <a
              className="text-accent underline underline-offset-2"
              href="https://status.fdfz.top/status"
              rel="noreferrer noopener"
              target="_blank"
            >
              在线状态监控
            </a>
            以获取更多信息。
          </p>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="secondary" onPress={() => window.location.reload()}>
              <LucideRefreshCw className="size-4" />
              重试
            </Button>
          </div>
        </Card.Content>
      </Card>
    </div>
  );
}
