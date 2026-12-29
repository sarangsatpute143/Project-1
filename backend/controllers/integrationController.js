import crypto from "node:crypto";
import twilio from "twilio";
import { isCloudinaryConfigured } from "../services/cloudinaryService.js";
import { sendVerificationOtpEmail } from "../services/emailService.js";

const PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const CODE_PATTERN = /^\d{4,10}$/;

const emailOtpStore = new Map();

function isTwilioConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_VERIFY_SERVICE_SID
  );
}

function createTwilioClient() {
  if (!isTwilioConfigured()) {
    return null;
  }

  return twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );
}

export function mapsConfig(_req, res) {
  const mapsApiKey = process.env.GOOGLE_MAPS_API_KEY || "";

  return res.json({
    mapsApiKey,
    configured: Boolean(mapsApiKey),
  });
}

export function integrationStatus(_req, res) {
  const razorpayConfigured = Boolean(
    process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET
  );

  return res.json({
    integrations: {
      googleOAuth: Boolean(process.env.GOOGLE_CLIENT_ID),
      googleMaps: Boolean(process.env.GOOGLE_MAPS_API_KEY),
      shippo: Boolean(process.env.SHIPPO_API_KEY),
      resend: Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM),
      twilioVerify: isTwilioConfigured(),
      cloudinary: isCloudinaryConfigured(),
      razorpay: razorpayConfigured,
      phonepe: Boolean(
        process.env.PHONEPE_CLIENT_ID &&
          process.env.PHONEPE_CLIENT_SECRET &&
          process.env.PHONEPE_CLIENT_VERSION
      ),
      googlePayViaRazorpayCredentials: razorpayConfigured,
    },
  });
}

function hashOtpCode(code) {
  return crypto.createHash("sha256").update(String(code)).digest("hex");
}

export async function sendOtp(req, res, next) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const phone = String(req.body?.phone || "").trim();

    if (email) {
      if (!EMAIL_PATTERN.test(email)) {
        return res.status(400).json({
          message: "Please enter a valid email address.",
        });
      }

      const emailConfigured = Boolean(
        process.env.RESEND_API_KEY && process.env.MAIL_FROM,
      );
      const code = emailConfigured
        ? String(crypto.randomInt(100000, 1000000))
        : "123456";

      emailOtpStore.set(email, {
        codeHash: hashOtpCode(code),
        expiresAt: Date.now() + 10 * 60 * 1000,
      });

      if (!emailConfigured) {
        if (process.env.NODE_ENV !== "production") {
          return res.json({
            message: "Verification code sent (Dev demo code: 123456).",
            devCode: "123456",
          });
        }
        return res.status(503).json({
          message: "Email OTP service is not configured.",
        });
      }

      await sendVerificationOtpEmail(email, code);
      return res.json({
        message: "Verification code sent to your email.",
      });
    }

    if (!PHONE_PATTERN.test(phone)) {
      return res.status(400).json({
        message:
          "Enter your phone in international format, for example +919876543210.",
      });
    }

    const client = createTwilioClient();

    if (!client) {
      if (process.env.NODE_ENV !== "production") {
        return res.json({
          message: "Verification code sent (Dev demo code: 123456).",
          devCode: "123456",
        });
      }
      return res.status(503).json({
        message: "SMS OTP is not configured.",
      });
    }

    await client.verify.v2
      .services(process.env.TWILIO_VERIFY_SERVICE_SID)
      .verifications.create({
        to: phone,
        channel: "sms",
      });

    return res.json({
      message: "Verification code sent.",
    });
  } catch (error) {
    next(error);
  }
}

export async function verifyOtp(req, res, next) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const phone = String(req.body?.phone || "").trim();
    const code = String(req.body?.code || "").trim();

    if (email) {
      if (!EMAIL_PATTERN.test(email) || !CODE_PATTERN.test(code)) {
        return res.status(400).json({
          message: "Provide your email address and 6-digit verification code.",
        });
      }

      const record = emailOtpStore.get(email);
      const isValidStored =
        record &&
        record.expiresAt > Date.now() &&
        record.codeHash === hashOtpCode(code);
      const isDevBypass =
        process.env.NODE_ENV !== "production" &&
        !process.env.RESEND_API_KEY &&
        code === "123456";

      if (!isValidStored && !isDevBypass) {
        return res.status(400).json({
          message: "Invalid or expired verification code.",
        });
      }

      emailOtpStore.delete(email);
      return res.json({
        verified: true,
        email,
        message: "Email address verified.",
      });
    }

    if (!PHONE_PATTERN.test(phone) || !CODE_PATTERN.test(code)) {
      return res.status(400).json({
        message: "Provide the phone number and verification code.",
      });
    }

    const client = createTwilioClient();

    if (!client) {
      if (process.env.NODE_ENV !== "production") {
        if (code === "123456") {
          return res.json({
            verified: true,
            phone,
            message: "Phone number verified.",
          });
        }
        return res.status(400).json({
          message: "Invalid verification code. (In dev/demo mode, use 123456)",
        });
      }
      return res.status(503).json({
        message: "SMS OTP is not configured.",
      });
    }

    const result = await client.verify.v2
      .services(process.env.TWILIO_VERIFY_SERVICE_SID)
      .verificationChecks.create({
        to: phone,
        code,
      });

    if (result.status !== "approved") {
      return res.status(400).json({
        message: "That verification code was not accepted.",
      });
    }

    return res.json({
      verified: true,
      phone,
      message: "Phone number verified.",
    });
  } catch (error) {
    next(error);
  }
}

function getShippoSenderAddress() {
  try {
    return JSON.parse(process.env.SHIPPO_FROM_ADDRESS_JSON);
  } catch {
    return null;
  }
}

function calculateParcelWeight(items) {
  const itemCount = items.reduce(
    (total, item) => total + Number(item.quantity ?? 1),
    0
  );

  // This example estimates each item as half a pound.
  return String(Math.max(0.5, itemCount * 0.5));
}

export async function shippingRates(req, res, next) {
  try {
    const shippoApiKey = process.env.SHIPPO_API_KEY;
    const senderAddressJson = process.env.SHIPPO_FROM_ADDRESS_JSON;

    if (!shippoApiKey || !senderAddressJson) {
      return res.status(503).json({
        message: "Shipping rates are not configured.",
      });
    }

    const senderAddress = getShippoSenderAddress();

    if (!senderAddress) {
      return res.status(500).json({
        message: "SHIPPO_FROM_ADDRESS_JSON must contain valid JSON.",
      });
    }

    const body = req.body || {};
    const destination = body.toAddress;
    const items = Array.isArray(body.items) ? body.items : [];

    if (
      !destination?.street1 ||
      !destination?.city ||
      !destination?.zip ||
      !destination?.country
    ) {
      return res.status(400).json({
        message: "A complete destination address is required for a shipping quote.",
      });
    }

    const quantitiesAreValid = items.every((item) => {
      const quantity = Number(item?.quantity ?? 1);
      return Number.isInteger(quantity) && quantity >= 1 && quantity <= 99;
    });

    if (!quantitiesAreValid) {
      return res.status(400).json({
        message: "One or more item quantities are invalid.",
      });
    }

    const shipment = {
      address_from: senderAddress,
      address_to: destination,
      parcels: [
        {
          length: "10",
          width: "8",
          height: "4",
          distance_unit: "in",
          weight: calculateParcelWeight(items),
          mass_unit: "lb",
        },
      ],
      async: false,
    };

    const response = await fetch("https://api.goshippo.com/shipments/", {
      method: "POST",
      headers: {
        Authorization: `ShippoToken ${shippoApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(shipment),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      return res.status(502).json({
        message:
          result.detail || "Shippo could not calculate rates for that address.",
      });
    }

    const rates = Array.isArray(result.rates) ? result.rates : [];

    return res.json({
      rates: rates.map((rate) => ({
        id: rate.object_id,
        provider: rate.provider,
        service: rate.servicelevel?.name || rate.servicelevel?.token,
        amount: Number(rate.amount),
        currency: rate.currency,
        estimatedDays: rate.estimated_days,
      })),
    });
  } catch (error) {
    next(error);
  }
}