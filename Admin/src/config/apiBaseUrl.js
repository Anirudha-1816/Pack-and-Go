const DEFAULT_PRODUCTION_API_URL = "https://pack-and-go-pd7d.onrender.com";
const DEFAULT_LOCAL_API_URL = "http://localhost:8080";

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const isLocalhostUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(
  configuredApiUrl || ""
);

export const apiBaseUrl =
  configuredApiUrl && !(import.meta.env.PROD && isLocalhostUrl)
    ? configuredApiUrl.replace(/\/$/, "")
    : import.meta.env.PROD
      ? DEFAULT_PRODUCTION_API_URL
      : DEFAULT_LOCAL_API_URL;
