import assert from "node:assert/strict";
import test from "node:test";
import {
  isTrustedOrigin,
  parseGuestHosts,
  trustedOriginList,
} from "./utils.ts";

test("parseGuestHosts 去空格、转小写、去端口并过滤空值", () => {
  assert.deepEqual(parseGuestHosts(" DAPA.uno , mail.ddns.net:443 ,"), [
    "dapa.uno",
    "mail.ddns.net",
  ]);
  assert.deepEqual(parseGuestHosts(undefined), []);
  assert.deepEqual(parseGuestHosts("  ,,  "), []);
});

test("trustedOriginList 并入访客域名的 https origin", () => {
  const origins = trustedOriginList("https://dapax.cn", "", ["dapa.uno"]);
  assert.ok(origins.includes("https://dapa.uno"));
  assert.ok(origins.includes("https://dapax.cn"));
  assert.ok(origins.includes("https://www.dapax.cn"));
});

test("isTrustedOrigin 认可访客域名，拒绝未登记域名", () => {
  assert.ok(
    isTrustedOrigin("https://dapax.cn", "https://dapa.uno", "", ["dapa.uno"]),
  );
  assert.ok(
    !isTrustedOrigin("https://dapax.cn", "https://evil.com", "", ["dapa.uno"]),
  );
  assert.ok(!isTrustedOrigin("https://dapax.cn", null, "", ["dapa.uno"]));
});
