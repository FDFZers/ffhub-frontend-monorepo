import { AlertDialog, Button } from "@heroui/react";
import { LucideIdCard } from "lucide-react";

interface RealNameConfirmDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** 应用名称，用于提示用户正在授权给哪个应用。 */
  appName?: string;
  loading?: boolean;
  onConfirm: () => void;
}

/**
 * 应用请求读取真实姓名时的二次确认。
 * 使用 AlertDialog：必须显式选择「取消」或「确认授权」，不能点击遮罩关闭。
 */
export default function RealNameConfirmDialog({
  isOpen,
  onOpenChange,
  appName,
  loading = false,
  onConfirm,
}: RealNameConfirmDialogProps) {
  return (
    <AlertDialog isOpen={isOpen} onOpenChange={onOpenChange}>
      <AlertDialog.Backdrop isDismissable={false}>
        <AlertDialog.Container placement="center" size="sm">
          <AlertDialog.Dialog>
            <AlertDialog.Header>
              <AlertDialog.Icon status="warning">
                <LucideIdCard className="size-5" />
              </AlertDialog.Icon>
              <AlertDialog.Heading>确认授权真实姓名</AlertDialog.Heading>
            </AlertDialog.Header>

            <AlertDialog.Body>
              <p>
                {appName ? `「${appName}」` : "该应用"}
                将获得读取你真实姓名的权限。请确认你信任该应用后再继续。
              </p>
            </AlertDialog.Body>

            <AlertDialog.Footer>
              <Button isDisabled={loading} variant="tertiary" onPress={() => onOpenChange(false)}>
                取消
              </Button>
              <Button isPending={loading} onPress={onConfirm}>
                确认授权
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}
