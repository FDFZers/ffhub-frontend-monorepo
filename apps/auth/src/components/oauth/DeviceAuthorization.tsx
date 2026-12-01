import type { DeviceAuthorizationPreview } from "@repo/shared/api/oauth/types.ts";

import { toast } from "@heroui/react";
import { decideDevice, getDevicePreview } from "@repo/shared/api/oauth/api.ts";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";

import { hasRealNamePermission } from "../../utils/oauth.ts";
import ConsentOptions from "./ConsentOptions.tsx";
import OAuthAuthorizationCard from "./OAuthAuthorizationCard.tsx";
import OAuthDecisionButtons, { type OAuthDecisionAction } from "./OAuthDecisionButtons.tsx";
import OAuthResultCard from "./OAuthResultCard.tsx";
import RealNameConfirmDialog from "./RealNameConfirmDialog.tsx";

type Decision = "approved" | "denied" | null;

interface DeviceAuthorizationProps {
  userCode: string;
}

export default function DeviceAuthorization({ userCode }: DeviceAuthorizationProps) {
  const navigate = useNavigate();

  const [preview, setPreview] = useState<DeviceAuthorizationPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [decision, setDecision] = useState<Decision>(null);
  const [action, setAction] = useState<OAuthDecisionAction>(null);
  const [allowNotifications, setAllowNotifications] = useState(false);
  const [allowStats, setAllowStats] = useState(false);
  const [confirmRealName, setConfirmRealName] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setPreview(null);
    setDecision(null);

    getDevicePreview(userCode)
      .then((data) => {
        if (cancelled) return;
        setPreview(data);
        setAllowNotifications(data.notifications_available && data.allow_notifications);
        setAllowStats(data.stats_available && data.allow_stats);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error("[FFHub Auth] 读取设备授权信息失败", error);
        const message = error instanceof Error ? error.message : "无法读取设备授权信息";
        setLoadError(message);
        toast.danger("无法读取设备授权信息", { description: message });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userCode]);

  const handleBack = useCallback(() => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      void navigate("/oauth/device");
    }
  }, [navigate]);

  const decide = useCallback(
    async (approve: boolean) => {
      if (!preview || action !== null) return;

      setAction(approve ? "approve" : "deny");

      try {
        await decideDevice({
          user_code: preview.user_code,
          approve,
          allow_notifications: preview.notifications_available && allowNotifications,
          allow_stats: preview.stats_available && allowStats,
        });
        setDecision(approve ? "approved" : "denied");
      } catch (error: unknown) {
        console.error("[FFHub Auth] 设备授权操作失败", error);
        toast.danger("设备授权失败", {
          description: error instanceof Error ? error.message : "设备授权操作失败，请稍后重试",
        });
      } finally {
        setAction(null);
      }
    },
    [action, preview, allowNotifications, allowStats],
  );

  const needsRealNameConfirm = preview !== null && hasRealNamePermission(preview.permissions);

  const handleApprove = useCallback(() => {
    if (needsRealNameConfirm) {
      setConfirmRealName(true);
      return;
    }
    void decide(true);
  }, [decide, needsRealNameConfirm]);

  const status = decision ?? preview?.status ?? null;

  if (status === "approved" || status === "denied") {
    return <OAuthResultCard status={status} />;
  }

  return (
    <>
      <OAuthAuthorizationCard
        app={preview?.app}
        error={loadError}
        extra={
          preview ? (
            <ConsentOptions
              allowNotifications={allowNotifications}
              allowStats={allowStats}
              disabled={action !== null}
              experienceAvailable={preview.experience_available}
              notificationsAvailable={preview.notifications_available}
              onAllowNotificationsChange={setAllowNotifications}
              onAllowStatsChange={setAllowStats}
              statsAvailable={preview.stats_available}
              userNotificationsEnabled={preview.user_notifications_enabled}
            />
          ) : null
        }
        footer={
          preview ? (
            <OAuthDecisionButtons
              action={action}
              onApprove={handleApprove}
              onDeny={() => void decide(false)}
            />
          ) : null
        }
        loading={loading}
        loadingText="正在加载设备授权信息…"
        onBack={handleBack}
        permissions={preview?.permissions}
      />

      <RealNameConfirmDialog
        appName={preview?.app.name}
        isOpen={confirmRealName}
        loading={action !== null}
        onConfirm={() => {
          setConfirmRealName(false);
          void decide(true);
        }}
        onOpenChange={setConfirmRealName}
      />
    </>
  );
}
