import { Button, Link, Typography } from "@heroui/react";
import { LucideRefreshCw, LucideServerCrash } from "lucide-react";

import StatusCard from "./StatusCard.tsx";

interface AuthServiceUnavailableProps {
  /** 具体错误说明；没有时只提示服务不可用。 */
  message?: string | null;
  /** 重试回调；默认整页刷新。 */
  onRetry?: () => void;
}

/**
 * 账号服务不可用时的兜底页。
 * 关键点：这里**不能**跳转到登录页——如果 space 和 auth 对「是否已登录」的判断
 * 因为接口故障而不一致，两边互相跳转就会无限循环。
 */
export default function AuthServiceUnavailable({ message, onRetry }: AuthServiceUnavailableProps) {
  return (
    <StatusCard
      description="账号服务暂时不可用。"
      footer={
        <Button
          className="w-full"
          variant="secondary"
          onPress={() => (onRetry ? onRetry() : window.location.reload())}
        >
          <LucideRefreshCw className="size-4" />
          重试
        </Button>
      }
      icon={LucideServerCrash}
      page
      title="无法验证登录状态"
      tone="danger"
    >
      {message ? (
        <Typography type="body-sm" color="muted">
          {message}
        </Typography>
      ) : null}
      <Typography type="body-sm" color="muted">
        请查看
        <Link href="https://status.fdfz.top/status" rel="noreferrer noopener" target="_blank">
          在线状态监控
        </Link>
        以获取更多信息。
      </Typography>
    </StatusCard>
  );
}
