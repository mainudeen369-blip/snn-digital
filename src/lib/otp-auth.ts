import { getStoreConfig } from "@/lib/store/repository";
import { isValidIndianMobile, normalizeIndianMobile } from "@/lib/phone";

export type OtpPurpose = "signup" | "login";

export function smsPackageReady() {
  return Boolean(
    process.env.SMS_API_KEY ||
      process.env.MSG91_AUTH_KEY ||
      process.env.TWILIO_AUTH_TOKEN,
  );
}

export async function otpSettings() {
  const config = await getStoreConfig();
  return config.auth;
}

export async function assertOtpAvailable(purpose: OtpPurpose) {
  const auth = await otpSettings();
  const enabled = purpose === "signup" ? auth.otpSignupEnabled : auth.otpLoginEnabled;
  if (!enabled) {
    throw new Error(
      "Mobile OTP is not enabled yet. You can register and sign in freely with your mobile number and password.",
    );
  }
  if (auth.otpProvider === "none" || !smsPackageReady()) {
    throw new Error(
      "The SMS package is not connected yet. Keep using free mobile and password access until OTP is purchased and configured.",
    );
  }
}

export function requireMobile(phone: string) {
  const mobile = normalizeIndianMobile(phone);
  if (!isValidIndianMobile(mobile)) {
    throw new Error("Enter a valid 10-digit mobile number");
  }
  return mobile;
}
