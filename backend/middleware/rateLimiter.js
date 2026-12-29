import rateLimit from "express-rate-limit";

/**
 * General API Limiter
 * Allows up to 300 requests per 15-minute window per IP.
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 429,
    message: "Too many requests from this IP. Please try again after 15 minutes.",
  },
});

/**
 * Strict Auth Limiter
 * Defends login, register, and password reset against credential stuffing / brute-force attacks.
 * Allows up to 10 attempts per 15-minute window.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 429,
    message: "Too many authentication attempts. Please wait 15 minutes before trying again.",
  },
});

/**
 * SMS OTP Rate Limiter
 * Prevents SMS bombing and Twilio balance draining.
 * Allows up to 5 OTP requests per 10-minute window per IP.
 */
export const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 429,
    message: "Too many OTP requests. Please wait a few minutes before requesting another code.",
  },
});

