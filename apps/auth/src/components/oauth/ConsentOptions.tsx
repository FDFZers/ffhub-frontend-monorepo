import type { ReactNode } from "react";

import { Switch, Typography } from "@heroui/react";
import { LucideBell, LucideChartLine } from "lucide-react";

interface ConsentOptionsProps {
  /** 应用是否具备发送通知的能力；为 false 时不展示该选项。 */
  notificationsAvailable: boolean;
  allowNotifications: boolean;
  /** 用户在账号安全中的第三方应用通知总开关。 */
  userNotificationsEnabled: boolean;
  statsAvailable: boolean;
  allowStats: boolean;
  disabled?: boolean;
  onAllowNotificationsChange: (value: boolean) => void;
  onAllowStatsChange: (value: boolean) => void;
}

function ConsentRow({
  icon,
  title,
  description,
  hint,
  selected,
  disabled,
  onChange,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  hint?: string;
  selected: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="border-border/70 flex items-start justify-between gap-3 rounded-xl border p-3">
      <div className="flex min-w-0 items-start gap-3">
        <span className="bg-surface-secondary flex size-9 shrink-0 items-center justify-center rounded-lg">
          {icon}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <Typography type="body" weight="semibold">
            {title}
          </Typography>
          <Typography type="body-sm" color="muted">
            {description}
          </Typography>
          {hint ? (
            <Typography type="body-xs" className="text-warning">
              {hint}
            </Typography>
          ) : null}
        </div>
      </div>
      <Switch className="shrink-0" isDisabled={disabled} isSelected={selected} onChange={onChange}>
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
        </Switch.Content>
      </Switch>
    </div>
  );
}

/** 授权确认页的附加授权项：发送通知与写入统计数据。 */
export default function ConsentOptions({
  notificationsAvailable,
  allowNotifications,
  userNotificationsEnabled,
  statsAvailable,
  allowStats,
  disabled = false,
  onAllowNotificationsChange,
  onAllowStatsChange,
}: ConsentOptionsProps) {
  if (!notificationsAvailable && !statsAvailable) return null;

  return (
    <section className="flex flex-col gap-2">
      <Typography type="body-sm" color="muted">
        可选的账户能力
      </Typography>
      <div className="flex flex-col gap-2">
        {notificationsAvailable ? (
          <ConsentRow
            description="允许该应用向你发送站内、邮件或 QQ 通知。"
            disabled={disabled}
            hint={
              userNotificationsEnabled
                ? undefined
                : "你已在「账号与安全」中关闭第三方应用通知，需重新开启后才会实际收到。"
            }
            icon={<LucideBell className="text-muted size-4" />}
            selected={allowNotifications}
            title="发送通知"
            onChange={onAllowNotificationsChange}
          />
        ) : null}
        {statsAvailable ? (
          <ConsentRow
            description="允许该应用读取并更新你的统计数据（如使用时长、完成数量等）。"
            disabled={disabled}
            icon={<LucideChartLine className="text-muted size-4" />}
            selected={allowStats}
            title="更新统计数据"
            onChange={onAllowStatsChange}
          />
        ) : null}
      </div>
    </section>
  );
}
