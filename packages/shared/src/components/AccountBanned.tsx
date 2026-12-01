import { Button, Separator, Surface, Typography } from "@heroui/react";
import { LucideBan } from "lucide-react";

import type { BannedResponse } from "../api/auth/types.ts";

import { useLogout } from "../hooks/useLogout.ts";
import StatusCard from "./StatusCard.tsx";

interface AccountBannedProps {
  ban: BannedResponse;
  /** 已处于 Card 容器中时传 false（例如登录页内嵌）。 */
  page?: boolean;
  /** 自定义底部操作；默认退出登录。 */
  onBack?: () => void;
}

function formatEndTime(value: BannedResponse["end_time"]): string {
  if (!value) return "永久封禁";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "未知";
  return date.toLocaleString("zh-CN", { hour12: false });
}

/** 账号封禁提示；默认全屏展示，也可内嵌到登录页的卡片里。 */
export default function AccountBanned({ ban, page = true, onBack }: AccountBannedProps) {
  const logout = useLogout();

  return (
    <StatusCard
      description="请等待解封或联系管理员处理。"
      footer={
        <Button
          className="w-full"
          variant="tertiary"
          onPress={() => {
            if (onBack) onBack();
            else void logout();
          }}
        >
          {onBack ? "返回登录" : "退出登录"}
        </Button>
      }
      icon={LucideBan}
      page={page}
      title="账号已被封禁"
      tone="danger"
    >
      <Surface variant="secondary" className="flex w-md flex-col gap-3 rounded-2xl p-4">
        <div className="flex items-start justify-between gap-3">
          <Typography color="muted" type="body-sm">
            封禁原因
          </Typography>
          <Typography className="text-right break-all" type="body-sm">
            {ban.reason || "未知"}
          </Typography>
        </div>
        <Separator />
        <div className="flex items-center justify-between gap-3">
          <Typography color="muted" type="body-sm">
            解封时间
          </Typography>
          <Typography type="body-sm">{formatEndTime(ban.end_time)}</Typography>
        </div>
      </Surface>
    </StatusCard>
  );
}
