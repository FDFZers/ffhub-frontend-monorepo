import StatusCard from "@repo/shared/components/StatusCard.tsx";
import { LucideCircleCheck, LucideCircleX } from "lucide-react";

interface OAuthResultCardProps {
  status: "approved" | "denied";
}

/** 设备授权完成后的结果页：与其它状态页共用同一套布局。 */
export default function OAuthResultCard({ status }: OAuthResultCardProps) {
  const approved = status === "approved";

  return (
    <StatusCard
      description={approved ? "现在可以关闭此页面，返回设备继续操作。" : "现在可以关闭此页面。"}
      icon={approved ? LucideCircleCheck : LucideCircleX}
      title={approved ? "授权成功" : "已拒绝授权"}
      tone={approved ? "success" : "danger"}
    />
  );
}
