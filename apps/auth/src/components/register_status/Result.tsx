import type { StatusResponse } from "@repo/shared/api/reg_req/api.ts";
import type { StatusTone } from "@repo/shared/components/StatusCard.tsx";
import type { LucideIcon } from "lucide-react";

import { Button, Separator, Surface, Typography } from "@heroui/react";
import StatusCard from "@repo/shared/components/StatusCard.tsx";
import { LucideCircleCheck, LucideCircleX, LucideClock } from "lucide-react";
import { useNavigate } from "react-router";

import { formatDateTime } from "../../utils/datetime.ts";

interface Props {
  result: StatusResponse;
  onBack: () => void;
}

const STATUS_META: Record<
  StatusResponse["status"],
  { title: string; description: string; icon: LucideIcon; tone: StatusTone }
> = {
  pending: {
    title: "审核中",
    description: "你的注册申请正在等待管理员审核。",
    icon: LucideClock,
    tone: "warning",
  },
  approved: {
    title: "审核已通过",
    description: "你的注册申请已通过审核，现在可以登录了。",
    icon: LucideCircleCheck,
    tone: "success",
  },
  rejected: {
    title: "审核未通过",
    description: "很遗憾，你的注册申请未通过审核。",
    icon: LucideCircleX,
    tone: "danger",
  },
};

function Result({ result, onBack }: Props) {
  const navigate = useNavigate();

  const meta = STATUS_META[result.status];
  const reviewedAt = result.reviewed_at ? formatDateTime(result.reviewed_at, true) : null;
  const reviewComment = result.review_comment?.trim() || null;

  const primaryAction =
    result.status === "approved"
      ? { label: "前往登录", onPress: () => navigate("/login") }
      : result.status === "rejected"
        ? { label: "重新申请", onPress: () => navigate("/register") }
        : null;

  return (
    <StatusCard
      description={meta.description}
      footer={
        <div className="flex w-full justify-between gap-2">
          <Button className="w-full" variant="tertiary" onPress={onBack}>
            返回查询
          </Button>
          {primaryAction && (
            <Button className="w-full" onPress={primaryAction.onPress}>
              {primaryAction.label}
            </Button>
          )}
        </div>
      }
      icon={meta.icon}
      title={meta.title}
      tone={meta.tone}
    >
      {(reviewedAt || reviewComment) && (
        <Surface variant="secondary" className="flex w-md flex-col gap-3 rounded-2xl p-4">
          {reviewedAt && (
            <div className="flex items-center justify-between gap-3">
              <Typography color="muted" type="body-sm">
                审核时间
              </Typography>
              <Typography type="body-sm">{reviewedAt}</Typography>
            </div>
          )}
          {reviewedAt && reviewComment && <Separator />}
          {reviewComment && (
            <div className="flex items-start justify-between gap-3">
              <Typography color="muted" type="body-sm">
                审核留言
              </Typography>
              <Typography className="text-right break-all" type="body-sm">
                {reviewComment}
              </Typography>
            </div>
          )}
        </Surface>
      )}
    </StatusCard>
  );
}

export default Result;
