import type { WebDeviceInfo } from "@/domain/auth/ports";

/**
 * 웹 기기 정보 — 백엔드 DeviceInfoSchema 에 맞춘다: platform 'web', os_version 1~20자, app_version x.y.z.
 * 브라우저 문자열(User-Agent)에서 OS 이름만 고른다(버전 · 기종은 보내지 않는다 — 기기 지문을 늘리지 않는다).
 */
export class WebDeviceInfoFactory {
  constructor(private readonly appVersion: string) {}

  create(deviceId: string, userAgent: string | null): WebDeviceInfo {
    return { device_id: deviceId, platform: "web", os_version: this.osName(userAgent ?? ""), app_version: this.appVersion };
  }

  private osName(ua: string): string {
    if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
    if (/Android/.test(ua)) return "Android";
    if (/Windows/.test(ua)) return "Windows";
    if (/Mac OS X|Macintosh/.test(ua)) return "macOS";
    if (/CrOS/.test(ua)) return "ChromeOS";
    if (/Linux/.test(ua)) return "Linux";
    return "web";
  }
}
