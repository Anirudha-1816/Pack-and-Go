import test from "node:test";
import assert from "node:assert/strict";
import { getDeviceInfo } from "../src/utils/device/deviceInfo.js";

test("classifies desktop browsers even when UAParser omits a device type", () => {
  const info = getDeviceInfo(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
  );

  assert.equal(info.deviceType, "desktop");
  assert.match(info.operatingSystem, /Windows/);
  assert.match(info.browser, /Chrome/);
});

test("keeps unknown device type when the user agent cannot identify a device", () => {
  assert.equal(getDeviceInfo("").deviceType, "unknown");
});
