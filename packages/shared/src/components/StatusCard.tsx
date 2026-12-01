import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Card } from "@heroui/react";
import clsx from "clsx";

export type StatusTone = "success" | "warning" | "danger" | "accent" | "muted";

const TONE_CLASSES: Record<StatusTone, string> = {
  success: "bg-success/10 text-success",
  warning: "bg-warning/15 text-warning",
  danger: "bg-danger-soft text-danger-soft-foreground",
  accent: "bg-accent/10 text-accent",
  muted: "bg-surface-secondary text-muted",
};

interface StatusCardProps {
  icon: LucideIcon;
  tone?: StatusTone;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /**
   * 全屏模式：自带一个居中的 Card，用于独立状态页（封禁、服务不可用等）。
   * 为 false 时只渲染 Card 片段，供已有 Card 容器的页面（登录、注册流程）内嵌使用。
   */
  page?: boolean;
  /** 页面外层类名，仅 page 模式生效。 */
  className?: string;
}

/**
 * 状态页的统一样式：图标方块 + 标题/说明，可选内容与底部操作。
 * 封禁页、服务不可用页以及注册/找回密码/授权等结果页共用这一套布局。
 */
export default function StatusCard({
  icon: Icon,
  tone = "muted",
  title,
  description,
  children,
  footer,
  page = false,
  className,
}: StatusCardProps) {
  const body = (
    <>
      <Card.Header>
        <div className="flex items-center gap-3">
          <span
            className={clsx(
              "flex size-12 shrink-0 items-center justify-center rounded-xl",
              TONE_CLASSES[tone],
            )}
          >
            <Icon aria-hidden className="size-6" />
          </span>
          <div className="flex min-w-0 flex-col">
            <Card.Title>{title}</Card.Title>
            {description ? <Card.Description>{description}</Card.Description> : null}
          </div>
        </div>
      </Card.Header>
      {children ? <Card.Content>{children}</Card.Content> : null}
      {footer ? <Card.Footer>{footer}</Card.Footer> : null}
    </>
  );

  if (!page) return body;

  return (
    <div className={clsx("flex min-h-dvh items-center justify-center px-4 py-10", className)}>
      <Card className="w-full max-w-lg">{body}</Card>
    </div>
  );
}
