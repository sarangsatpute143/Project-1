import type { SavedAddress, User, WalletBalance } from "../types";
import { DEMO_MODE, del, post, put, request, type ApiError } from "./apiClient";

export interface AuthResponse {
  token?: string;
  user?: User;
  message?: string;
}

/* ==========================================================================
   AUTHENTICATION, PROFILE, ADDRESS BOOK, PASSWORD, OTP & WALLET
   ========================================================================== */

export async function registerUser(
  name: string,
  email: string,
  password: string,
  phone?: string,
): Promise<AuthResponse> {
  return post<AuthResponse>("/auth/register", {
    name,
    email,
    password,
    ...(phone && { phone }),
  });
}

export async function signIn(
  email: string,
  password: string,
): Promise<AuthResponse> {
  return post<AuthResponse>("/auth/login", { email, password });
}
export const SignIn = signIn;

export async function googleSignIn(credential: string): Promise<AuthResponse> {
  return post<AuthResponse>("/auth/google", { credential });
}

export async function getCurrentUser(): Promise<{ user?: User }> {
  return request<{ user?: User }>("/auth/me");
}

export async function updateProfile(
  data: Partial<Pick<User, "name" | "phone">>,
): Promise<AuthResponse> {
  return put<AuthResponse>("/auth/profile", data);
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ message?: string }> {
  return put("/auth/change-password", { currentPassword, newPassword });
}

export async function addSavedAddress(
  address: Omit<SavedAddress, "_id">,
): Promise<AuthResponse> {
  return post<AuthResponse>("/auth/addresses", address);
}

export async function updateSavedAddress(
  addressId: string,
  address: Partial<SavedAddress>,
): Promise<AuthResponse> {
  return put<AuthResponse>(
    `/auth/addresses/${encodeURIComponent(addressId)}`,
    address,
  );
}

export async function deleteSavedAddress(
  addressId: string,
): Promise<AuthResponse> {
  return del<AuthResponse>(
    `/auth/addresses/${encodeURIComponent(addressId)}`,
  );
}

export async function forgotPassword(
  email: string,
): Promise<{ message?: string }> {
  return post("/auth/forgot-password", { email });
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<{ message?: string }> {
  return post("/auth/reset-password", { token, newPassword });
}

/* ==========================================================================
   LOYALTY WALLET (/api/wallet)
   ========================================================================== */

export async function getWalletBalance(): Promise<WalletBalance> {
  const data = await request<{ wallet?: WalletBalance } & WalletBalance>(
    "/wallet",
  );
  return data.wallet || data;
}

export async function redeemWalletPoints(
  points: number,
  orderSubtotal = 0,
): Promise<{
  valid: boolean;
  pointsRedeemed: number;
  discount: number;
  remainingPoints: number;
}> {
  return post("/wallet/redeem", { points, orderSubtotal });
}

/* ==========================================================================
   SMS & EMAIL OTP VERIFICATION (/api/integrations/otp)
   ========================================================================== */

export async function sendOtp(
  phone: string,
): Promise<{ message: string; devCode?: string }> {
  try {
    return await post("/integrations/otp/send", { phone });
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    return {
      message: "Verification code sent (Demo code: 123456).",
      devCode: "123456",
    };
  }
}

export async function verifyOtp(
  phone: string,
  code: string,
): Promise<{ verified: boolean; phone: string; message: string }> {
  try {
    return await post("/integrations/otp/verify", { phone, code });
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    if (String(code).trim() === "123456") {
      return { verified: true, phone, message: "Phone number verified." };
    }
    throw new Error("Invalid verification code. (Demo mode: use 123456)", {
      cause: err,
    });
  }
}

export async function sendEmailOtp(
  email: string,
): Promise<{ message: string; devCode?: string }> {
  try {
    return await post("/integrations/otp/send", { email });
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    return {
      message: "Verification code sent (Demo code: 123456).",
      devCode: "123456",
    };
  }
}

export async function verifyEmailOtp(
  email: string,
  code: string,
): Promise<{ verified: boolean; email: string; message: string }> {
  try {
    return await post("/integrations/otp/verify", { email, code });
  } catch (err) {
    const error = err as ApiError;
    if (!DEMO_MODE || error.status) throw error;
    if (String(code).trim() === "123456") {
      return { verified: true, email, message: "Email address verified." };
    }
    throw new Error("Invalid verification code. (Demo mode: use 123456)", {
      cause: err,
    });
  }
}
