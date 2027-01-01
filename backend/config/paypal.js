import checkoutNodeJssdk from "@paypal/checkout-server-sdk";

const { PAYPAL_CLIENT_ID, PAYPAL_SECRET, PAYPAL_ENV } = process.env;
const { LiveEnvironment, PayPalHttpClient, SandboxEnvironment } = checkoutNodeJssdk.core;
const Environment = PAYPAL_ENV === "live" ? LiveEnvironment : SandboxEnvironment;

// null when PayPal is not set up; the payment routes then answer 503.
const paypalClient =
  PAYPAL_CLIENT_ID && PAYPAL_SECRET
    ? new PayPalHttpClient(new Environment(PAYPAL_CLIENT_ID, PAYPAL_SECRET))
    : null;

export default paypalClient;
