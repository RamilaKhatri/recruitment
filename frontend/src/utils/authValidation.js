export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (value) => EMAIL_PATTERN.test(String(value || "").trim());

export const passwordRules = (password) => {
  const value = String(password || "");

  return [
    { label: "At least 8 characters", valid: value.length >= 8 },
    { label: "One uppercase letter", valid: /[A-Z]/.test(value) },
    { label: "One lowercase letter", valid: /[a-z]/.test(value) },
    { label: "One number", valid: /\d/.test(value) },
    { label: "One special character", valid: /[^A-Za-z0-9]/.test(value) }
  ];
};

export const getPasswordError = (password) => {
  const failedRule = passwordRules(password).find((rule) => !rule.valid);

  return failedRule ? `Password must include ${failedRule.label.toLowerCase()}.` : null;
};

export const getApiErrorMessage = (data, fallback) => {
  const message = data && typeof data.message === "string" ? data.message.trim() : "";

  return message || fallback;
};
