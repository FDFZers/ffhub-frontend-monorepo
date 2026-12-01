import type { AuthorizationPreview } from "@repo/shared/api/oauth/types.ts";

import { toast } from "@heroui/react";
import { decideAuthorization, getAuthorizePreview } from "@repo/shared/api/oauth/api.ts";
import { useCallback, useEffect, useState } from "react";

import type { OAuthRequestParams } from "../../utils/oauth.ts";

import { hasRealNamePermission } from "../../utils/oauth.ts";
import ConsentOptions from "./ConsentOptions.tsx";
import OAuthAuthorizationCard from "./OAuthAuthorizationCard.tsx";
import OAuthDecisionButtons, { type OAuthDecisionAction } from "./OAuthDecisionButtons.tsx";
import RealNameConfirmDialog from "./RealNameConfirmDialog.tsx";

interface AuthorizationConsentProps {
  request: OAuthRequestParams;
}

export default function AuthorizationConsent({ request }: AuthorizationConsentProps) {
  const [preview, setPreview] = useState<AuthorizationPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [action, setAction] = useState<OAuthDecisionAction>(null);
  const [allowNotifications, setAllowNotifications] = useState(false);
  const [allowStats, setAllowStats] = useState(false);
  const [confirmRealName, setConfirmRealName] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setPreview(null);

    getAuthorizePreview({
      client_id: request.clientID,
      redirect_uri: request.redirectURI || undefined,
      state: request.state || undefined,
      code_challenge: request.codeChallenge || undefined,
    })
      .then((data) => {
        if (cancelled) return;
        setPreview(data);
        // 已有授权时沿用原设置，首次授权时按预览页的默认值。
        setAllowNotifications(data.notifications_available && data.allow_notifications);
        setAllowStats(data.stats_available && data.allow_stats);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error("[FFHub Auth] 读取授权请求失败", error);
        const message = error instanceof Error ? error.message : "无法读取授权请求信息";
        setLoadError(message);
        toast.danger("无法读取授权请求", { description: message });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [request]);

  const handleBack = useCallback(() => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.assign("/");
    }
  }, []);

  const decide = useCallback(
    async (approve: boolean) => {
      if (!preview || action !== null) return;

      setAction(approve ? "approve" : "deny");

      try {
        const result = await decideAuthorization({
          request_id: preview.request_id,
          approve,
          allow_notifications: preview.notifications_available && allowNotifications,
          allow_stats: preview.stats_available && allowStats,
        });

        if (!result.redirect_to) {
          throw new Error("授权结果缺少回调地址，请返回应用重试");
        }

        window.location.replace(result.redirect_to);
      } catch (error: unknown) {
        console.error("[FFHub Auth] 授权操作失败", error);
        toast.danger("授权失败", {
          description: error instanceof Error ? error.message : "授权操作失败，请稍后重试",
        });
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
