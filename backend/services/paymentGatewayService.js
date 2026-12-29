import crypto from "node:crypto";

let phonePeToken = null;
let phonePeTokenExpiresAt = 0;

function isPhonePeProduction() {
  return (
    String(process.env.PHONEPE_ENV || "sandbox").toLowerCase() ===
    "production"
  );
}

function phonePeBaseUrl() {
  if (isPhonePeProduction()) {
    return "https://api.phonepe.com/apis/pg";
  }

  return "https://api-preprod.phonepe.com/apis/pg-sandbox";
}

function phonePeTokenUrl() {
  if (isPhonePeProduction()) {
    return "https://api.phonepe.com/apis/identity-manager/v1/oauth/token";
  }

  return "https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token";
}

function getRazorpayAuthorization() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const credentials = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  return `Basic ${credentials}`;
}

async function parseResponse(response, fallbackMessage) {
  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      body.message || body.error?.description || fallbackMessage;

    const error = new Error(message);
    error.status = 502;
    throw error;
  }

  return body;
}

export function isGatewayConfigured(name) {
  if (name === "razorpay") {
    return Boolean(
      process.env.RAZORPAY_KEY_ID &&
        process.env.RAZORPAY_KEY_SECRET
    );
  }

  // PhonePe is used for other gateway names.
  return Boolean(
    process.env.PHONEPE_CLIENT_ID &&
      process.env.PHONEPE_CLIENT_SECRET &&
      process.env.PHONEPE_CLIENT_VERSION
  );
}

export async function getPhonePeAccessToken() {
  const tokenIsStillValid =
    phonePeToken && Date.now() < phonePeTokenExpiresAt - 60_000;

  if (tokenIsStillValid) {
    return phonePeToken;
  }

  const form = new URLSearchParams({
    client_id: process.env.PHONEPE_CLIENT_ID,
    client_version: process.env.PHONEPE_CLIENT_VERSION,
    client_secret: process.env.PHONEPE_CLIENT_SECRET,
    grant_type: "client_credentials",
  });

  const response = await fetch(phonePeTokenUrl(), {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
  });

  const body = await parseResponse(
    response,
    "PhonePe authorization failed. Check your credentials and environment."
  );

  if (!body.access_token) {
    const error = new Error("PhonePe did not return an access token.");
    error.status = 502;
    throw error;
  }

  phonePeToken = body.access_token;

  const expiryTime = Number(body.expires_at || 0) * 1000;

  if (expiryTime > Date.now()) {
    phonePeTokenExpiresAt = expiryTime;
  } else {
    const expiryInSeconds = Math.max(
      60,
      Number(body.expires_in || 300)
    );

    phonePeTokenExpiresAt = Date.now() + expiryInSeconds * 1000;
  }

  return phonePeToken;
}

export async function createPhonePeCheckout(order) {
  const token = await getPhonePeAccessToken();

  const orderId = String(order._id);
  const safeOrderId = orderId
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(-32);

  const merchantOrderId =
    `MH_${safeOrderId}_${Date.now().toString(36)}`.slice(0, 63);

  const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")[0]
    .trim()
    .replace(/\/$/, "");

  const redirectUrl =
    `${clientUrl}/?mh_payment=phonepe` +
    `&mh_order=${encodeURIComponent(orderId)}`;

  const checkoutDetails = {
    merchantOrderId,
    amount: Math.round(Number(order.total) * 100),
    expireAfter: 1200,
    paymentFlow: {
      type: "PG_CHECKOUT",
      merchantUrls: { redirectUrl },
    },
    metaInfo: {
      udf1: orderId,
      udf2: "MarketHub single-store order",
    },
  };

  const response = await fetch(`${phonePeBaseUrl()}/checkout/v2/pay`, {
    method: "POST",
    headers: {
      Authorization: `O-Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(checkoutDetails),
  });

  const body = await parseResponse(
    response,
    "Could not start the PhonePe checkout session."
  );

  if (!body.redirectUrl) {
    const error = new Error("PhonePe did not return a checkout URL.");
    error.status = 502;
    throw error;
  }

  return {
    merchantOrderId,
    redirectUrl: body.redirectUrl,
  };
}

export async function getPhonePeStatus(merchantOrderId) {
  const token = await getPhonePeAccessToken();

  const url =
    `${phonePeBaseUrl()}/checkout/v2/order/` +
    `${encodeURIComponent(merchantOrderId)}/status?details=false`;

  const response = await fetch(url, {
    headers: {
      Authorization: `O-Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  return parseResponse(
    response,
    "PhonePe could not return the payment status."
  );
}

export async function createRazorpayOrder(order) {
  const orderId = String(order._id);
  const safeOrderId = orderId
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(-30);

  const orderDetails = {
    amount: Math.round(Number(order.total) * 100),
    currency: "INR",
    receipt: `mh_${safeOrderId}`,
    notes: {
      markethubOrderId: orderId,
      paymentExperience: "Google Pay / UPI",
    },
  };

  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: getRazorpayAuthorization(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(orderDetails),
  });

  return parseResponse(
    response,
    "Could not initialize Razorpay checkout."
  );
}

export function verifyRazorpaySignature(orderId, paymentId, signature) {
  const expectedSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const expected = Buffer.from(expectedSignature);
  const received = Buffer.from(String(signature || ""));

  if (expected.length !== received.length) {
    return false;
  }

  return crypto.timingSafeEqual(expected, received);
}

export async function getRazorpayPayment(paymentId) {
  const url =
    `https://api.razorpay.com/v1/payments/` +
    encodeURIComponent(paymentId);

  const response = await fetch(url, {
    headers: {
      Authorization: getRazorpayAuthorization(),
    },
  });

  return parseResponse(
    response,
    "Could not verify payment status with Razorpay."
  );
}