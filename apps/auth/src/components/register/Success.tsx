import { Link, Surface, toast } from "@heroui/react";
import StatusCard from "@repo/shared/components/StatusCard.tsx";
import Tooltip from "@repo/shared/components/Tooltip.tsx";
import { LucideCircleCheck } from "lucide-react";

interface Props {
  id: string;
}

function Success({ id }: Props) {
  const copyID = async () => {
    try {
      await navigator.clipboard.writeText(id);
      toast.success("注册申请 ID 已复制");
    } catch (e: unknown) {
      console.error("[FFHub Auth] 复制注册申请 ID 失败", e);
      toast.danger("复制失败", { description: "请手动选择下方的 ID 复制" });
    }
  };

  return (
    <StatusCard
      description="我们将在 7 天内审核您的注册申请。"
      icon={LucideCircleCheck}
      title="注册申请提交成功"
      tone="success"
    >
      <p className="text-muted w-md text-sm">
        可使用下方的 ID 查询
        <Link href={`/reg_status?id=${encodeURIComponent(id)}`} target="_blank">
          注册申请审批状态
        </Link>
        。ID 将在关闭此标签页后消失，请点击下方复制并妥善保管！
      </p>
      <Tooltip delay={0}>
        <Tooltip.Trigger>
          <Surface
            className="group hover:bg-background-tertiary mt-2 flex w-md cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl p-4 transition-all"
            variant="secondary"
            onClick={copyID}
          >
            <p className="decoration-muted font-mono break-all underline-offset-2 group-hover:underline">
              {id}
            </p>
          </Surface>
        </Tooltip.Trigger>
        <Tooltip.Content placement="bottom">点击以复制 ID</Tooltip.Content>
      </Tooltip>
    </StatusCard>
  );
}

export default Success;
