import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import { useMutation, useQuery } from "@apollo/client";
import {
  GET_NOTIFICATION_SETTINGS,
  REMOVE_PUSH_SUBSCRIPTION,
  SAVE_PUSH_SUBSCRIPTION,
  UPDATE_NOTIFICATION_SETTINGS,
  type NotificationSettingsQueryData,
  type SavePushSubscriptionVariables,
  type UpdateNotificationSettingsData,
  type UpdateNotificationSettingsVariables,
} from "@/features/notifications/graphql/notifications";
import type { NotificationSettings } from "@/features/notifications/types/notifications";
import {
  currentPushSubscription,
  pushPermission,
  pushSupport,
  subscribeToPush,
  subscriptionInput,
} from "@/features/notifications/utils/push";
import { getErrorMessage } from "@/utils/errorHandling";

type Kind = Exclude<keyof NotificationSettings, "push">;

const KINDS: { key: Kind; label: string; hint: string }[] = [
  {
    key: "replies",
    label: "Comments and replies",
    hint: "On your work, and in discussions you follow",
  },
  {
    key: "mentions",
    label: "Mentions",
    hint: "When someone writes @your name",
  },
  {
    key: "likes",
    label: "Likes",
    hint: "When someone likes your preset or film sim",
  },
  {
    key: "saves",
    label: "Saves",
    hint: "When someone saves your work to a list",
  },
  {
    key: "drafts",
    label: "Draft reminders",
    hint: "Once a week at most, when drafts are waiting for a photo",
  },
];

/** Which notifications you get, and phone notifications for this device. */
const NotificationSettingsSection: React.FC = () => {
  const { data, loading } = useQuery<NotificationSettingsQueryData>(
    GET_NOTIFICATION_SETTINGS
  );
  const [updateSettings] = useMutation<
    UpdateNotificationSettingsData,
    UpdateNotificationSettingsVariables
  >(UPDATE_NOTIFICATION_SETTINGS);
  const [savePushSubscription] = useMutation<
    boolean,
    SavePushSubscriptionVariables
  >(SAVE_PUSH_SUBSCRIPTION);
  const [removePushSubscription] = useMutation(REMOVE_PUSH_SUBSCRIPTION);

  const settings = data?.myNotificationSettings;
  const publicKey = data?.pushPublicKey ?? null;
  const support = pushSupport();

  const [deviceOn, setDeviceOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(function readDeviceState() {
    let live = true;
    currentPushSubscription()
      .then((subscription) => {
        if (live)
          setDeviceOn(Boolean(subscription) && pushPermission() === "granted");
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const toggleKind = (key: Kind, value: boolean) => {
    if (!settings) return;
    void updateSettings({
      variables: { input: { [key]: value } },
      optimisticResponse: {
        updateNotificationSettings: { ...settings, [key]: value },
      },
      update(cache, result) {
        const next = result.data?.updateNotificationSettings;
        if (!next) return;
        cache.writeQuery({
          query: GET_NOTIFICATION_SETTINGS,
          data: { myNotificationSettings: next, pushPublicKey: publicKey },
        });
      },
    }).catch((err) => setError(getErrorMessage(err)));
  };

  const turnOnPush = async () => {
    if (!publicKey) return;
    setBusy(true);
    setError(null);
    try {
      const subscription = await subscribeToPush(publicKey);
      await savePushSubscription({
        variables: { subscription: subscriptionInput(subscription) },
      });
      if (settings && !settings.push) {
        await updateSettings({ variables: { input: { push: true } } });
      }
      setDeviceOn(true);
    } catch (err) {
      setError(
        getErrorMessage(err, "Couldn't turn on notifications for this device.")
      );
    } finally {
      setBusy(false);
    }
  };

  const turnOffPush = async () => {
    setBusy(true);
    setError(null);
    try {
      const subscription = await currentPushSubscription();
      if (subscription) {
        await removePushSubscription({
          variables: { endpoint: subscription.endpoint },
        });
        await subscription.unsubscribe();
      }
      setDeviceOn(false);
    } catch (err) {
      setError(
        getErrorMessage(err, "Couldn't turn off notifications for this device.")
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box
      sx={{ pt: { xs: 2, md: 3 }, pb: 1, borderTop: 1, borderColor: "divider" }}
    >
      <Stack spacing={2}>
        <Typography variant="h6" component="h2">
          Notifications
        </Typography>

        {error && (
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Stack spacing={0.5}>
          {KINDS.map(({ key, label, hint }) => (
            <FormControlLabel
              key={key}
              control={
                <Switch
                  checked={settings ? settings[key] : true}
                  disabled={loading || !settings}
                  onChange={(event) => toggleKind(key, event.target.checked)}
                />
              }
              label={
                <Box>
                  <Typography>{label}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {hint}
                  </Typography>
                </Box>
              }
              sx={{
                alignItems: "flex-start",
                ml: 0,
                gap: 1,
                "& .MuiSwitch-root": { mt: -0.5 },
              }}
            />
          ))}
        </Stack>
        <Typography variant="body2" color="text.secondary">
          Changes an admin makes to your work, and what happens to reports you
          make, always come through.
        </Typography>

        {publicKey && (
          <Stack spacing={1.5} sx={{ pt: 1 }}>
            <Typography sx={{ fontWeight: 600 }}>
              Phone notifications
            </Typography>
            {support === "needs-install" ? (
              <Typography variant="body2" color="text.secondary">
                On iPhone, add VISOR to your home screen first (Share, then Add
                to Home Screen), open it from there, and turn this on.
              </Typography>
            ) : support === "unsupported" ? (
              <Typography variant="body2" color="text.secondary">
                This browser can't receive notifications.
              </Typography>
            ) : (
              <>
                <Typography variant="body2" color="text.secondary">
                  {deviceOn
                    ? "This device gets a notification as soon as something happens."
                    : "Get a notification on this device as soon as something happens, even when VISOR is closed."}
                </Typography>
                <Box>
                  <Button
                    variant="outlined"
                    onClick={deviceOn ? turnOffPush : turnOnPush}
                    disabled={busy}
                    sx={{ borderRadius: 999 }}
                  >
                    {deviceOn
                      ? "Turn off for this device"
                      : "Turn on for this device"}
                  </Button>
                </Box>
              </>
            )}
          </Stack>
        )}
      </Stack>
    </Box>
  );
};

export default NotificationSettingsSection;
