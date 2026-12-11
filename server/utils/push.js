const webpush = require("web-push");
const { createLogger } = require("./logger");

const logger = createLogger("push");

/**
 * Web push for the installed app.
 *
 * Needs VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in the environment (generate a
 * pair once with `npx web-push generate-vapid-keys`). Without them push is
 * simply off: pushPublicKey reports null, the app hides the switch, and
 * in-app notifications carry on as before.
 */

const SUBJECT = process.env.VAPID_SUBJECT || "https://visor-c51a1.web.app";

let configured = null;
const isConfigured = () => {
  if (configured !== null) return configured;
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    configured = false;
    return configured;
  }
  try {
    webpush.setVapidDetails(SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
    configured = true;
  } catch (error) {
    logger.error("Invalid VAPID keys; push is off", error);
    configured = false;
  }
  return configured;
};

const publicKey = () => (isConfigured() ? process.env.VAPID_PUBLIC_KEY : null);

// The server POSTs to whatever endpoint a browser hands it, so only the real
// browser push services are accepted. Anything else would let a member point
// the server at an arbitrary address.
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^android\.googleapis\.com$/,
  /^web\.push\.apple\.com$/,
  /(^|\.)push\.apple\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)notify\.windows\.com$/,
];

const isAllowedEndpoint = (endpoint) => {
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  return (
    url.protocol === "https:" &&
    !url.port &&
    PUSH_HOSTS.some((host) => host.test(url.hostname))
  );
};

/**
 * Send one payload to every subscription. Returns the endpoints the push
 * service says are gone (404/410), so the caller can forget them.
 */
const sendToSubscriptions = async (subscriptions, payload) => {
  if (!isConfigured() || !subscriptions?.length) return [];

  const body = JSON.stringify(payload);
  const gone = [];

  await Promise.all(
    subscriptions.map(async (subscription) => {
      if (!isAllowedEndpoint(subscription.endpoint)) {
        gone.push(subscription.endpoint);
        return;
      }
      try {
        await webpush.sendNotification(
          { endpoint: subscription.endpoint, keys: subscription.keys },
          body,
          { TTL: 24 * 60 * 60, urgency: "normal", timeout: 10000 }
        );
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          gone.push(subscription.endpoint);
        } else {
          logger.error("Push send failed", error.message);
        }
      }
    })
  );

  return gone;
};

// Tests reset the cached configuration after changing the environment.
const resetForTests = () => {
  configured = null;
};

module.exports = {
  isAllowedEndpoint,
  publicKey,
  sendToSubscriptions,
  resetForTests,
};
