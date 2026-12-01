import { Button } from "@heroui/react";
import StatusCard from "@repo/shared/components/StatusCard.tsx";
import { LucideCircleCheck } from "lucide-react";

interface Props {
  onBack: () => void;
}

function Success({ onBack }: Props) {
  return (
    <StatusCard
      description="快去使用新密码重新登录复旦附中数字资源站吧！"
      footer={
        <Button className="w-full" onPress={onBack}>
          返回登录
        </Button>
      }
      icon={LucideCircleCheck}
      title="密码重置成功"
      tone="success"
    />
  );
}

export default Success;
