/**
 * Maps technical Supabase Auth error messages into plain, user-friendly copy.
 */
export function humanizeAuthError(rawMessage: string): string {
  const msg = rawMessage.toLowerCase();

  if (msg.includes("invalid login credentials")) {
    return "Incorrect email or password. Please double-check and try again.";
  }
  if (msg.includes("email not confirmed")) {
    return "Please confirm your email address using the link we sent you before signing in.";
  }
  if (msg.includes("user already registered") || msg.includes("already been registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (msg.includes("password should be at least")) {
    return "Your password must be at least 6 characters long.";
  }
  if (msg.includes("rate limit") || msg.includes("too many requests")) {
    return "Too many attempts right now. Please wait a minute and try again.";
  }
  if (msg.includes("invalid email")) {
    return "Please enter a valid email address.";
  }

  return "We couldn't sign you in right now. Please try again.";
}
