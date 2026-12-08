// Limits and patterns the client and the server both enforce.
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MAX_NAME_LENGTH = 60;
export const MAX_OPTION_LENGTH = 60;
export const MAX_RISK_LENGTH = 20;
export const MIN_PASSWORD_LENGTH = 8;
export const SUPPORT_TOPICS = ["Account", "Trade log", "Dashboard", "Something else"];
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES_PER_TRADE = 6;
