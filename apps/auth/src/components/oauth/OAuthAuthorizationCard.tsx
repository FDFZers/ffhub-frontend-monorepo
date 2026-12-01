import type { AppInfo } from "@repo/shared/api/apps/types.ts";
import type { OAuthPermissionInfo } from "@repo/shared/api/oauth/types.ts";
import type { ReactNode } from "react";

import { Button, Card, Spinner } from "@heroui/react";
import StatusCard from "@repo/shared/components/StatusCard.tsx";
import { LucideCircleExclamationPoint } from "lucide-react";

import AppSummary from "./AppSummary.tsx";
import PermissionChecklist from "./PermissionChecklist.tsx";

interface OAuthAuthorizationCardProps {
  app?: AppInfo;
  permissions?: OAuthPermissionInfo[];
  /** 权限清单之后的附加授权项（通知、统计等）。 */
  extra?: ReactNode;
  loading?: boolean;
  loadingText?: string;
  error?: string | null;
  onBack?: () => void;
  footer?: ReactNode;
}

/** 普通授权与设备授权共用的授权卡片。 */
export default function OAuthAuthorizationCard({
  app,
  permissions = [],
  extra,
  loading = false,
  loadingText = "正在加载授权请求…",
  error = null,
  onBack,
  footer,
}: OAuthAuthorizationCardProps) {
  if (loading) {
    return (
      <>
        <Card.Header className="mb-2">
          <Card.Title>应用授权</Card.Title>
          <Card.Description>{loadingText}</Card.Description>
        </Card.Header>
        <Card.Content className="flex w-sm items-center justify-center pt-2 pb-14">
          <Spinner size="lg" />
        </Card.Content>
      </>
    );
  }

  if (error || !app) {
    return (
      <StatusCard
        description={error ?? "请返回应用重新发起授权"}
        footer={
          <Button className="w-sm" variant="primary" onPress={onBack}>
            返回
          </Button>
        }
        icon={LucideCircleExclamationPoint}
        title="授权请求获取失败"
        tone="danger"
      />
    );
  }

  return (
    <>
      <Card.Header className="mb-2">
        <AppSummary app={app} />
        <Card.Title className="mt-4">应用授权</Card.Title>
        <Card.Description>
          “{app.name}”请求访问你的账户。授权后，该应用将能够以你的身份使用下列权限。
        </Card.Description>
      </Card.Header>

      <Card.Content className="flex w-lg max-w-full flex-col gap-4">
        <PermissionChecklist permissions={permissions} />
        {extra}
      </Card.Content>

      {footer ? <Card.Footer className="mt-4 flex gap-2">{footer}</Card.Footer> : null}
    </>
  );
}
