
import { UAParser } from "ua-parser-js";

export const getDeviceInfo = (userAgent) => {
  const parser = new UAParser(userAgent || "");
  const result = parser.getResult();
  const deviceType =
    result.device.type ||
    (result.browser.name || result.os.name ? "desktop" : "unknown");

  return {
    deviceType,

    operatingSystem:
      [
        result.os.name,
        result.os.version,
      ]
        .filter(Boolean)
        .join(" ") || "Unknown",

    browser:
      [
        result.browser.name,
        result.browser.version,
      ]
        .filter(Boolean)
        .join(" ") || "Unknown",
  };
}; 