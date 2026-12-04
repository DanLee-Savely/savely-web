import type { RandomSource } from "@/domain/auth/OAuthTransaction";
import { toBase64Url } from "./base64url";

// CSPRNG(WebCrypto). Worker · Node 모두 globalThis.crypto 가 있다
export class WebCryptoRandom implements RandomSource {
  token(bytes: number): string {
    return toBase64Url(crypto.getRandomValues(new Uint8Array(bytes)));
  }
}
