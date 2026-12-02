export const LOGIN_METHOD_LABELS = {
  google: "Google",
  google_link: "Google (linked)",
  password: "Password",
  email_otp: "Email code",
  phone_otp: "Mobile OTP",
  password_reset: "Password reset",
};

export function describeLoginClient(event) {
  if (!event) return "";
  if (event.client === "app") {
    const p = (event.platform || "").toLowerCase();
    return p === "ios" ? "iOS app" : p === "android" ? "Android app" : "App";
  }
  return event.platform === "mobile_web" ? "Mobile web" : "Web";
}
