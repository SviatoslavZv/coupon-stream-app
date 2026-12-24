// lib/networks/config.ts
//
// The network settings from the environment (lib/server-env.ts). A network
// with any value missing is simply off: the import skips it and says so.

import "server-only";
import { getServerEnv } from "@/lib/server-env";
import type { CjConfig } from "@/lib/networks/cj-client";
import type { RakutenConfig } from "@/lib/networks/rakuten-client";

export function getCjConfig(): CjConfig | null {
  const { CJ_PERSONAL_ACCESS_TOKEN, CJ_COMPANY_ID, CJ_WEBSITE_ID } =
    getServerEnv();
  if (!CJ_PERSONAL_ACCESS_TOKEN || !CJ_COMPANY_ID || !CJ_WEBSITE_ID) {
    return null;
  }
  return {
    token: CJ_PERSONAL_ACCESS_TOKEN,
    companyId: CJ_COMPANY_ID,
    websiteId: CJ_WEBSITE_ID,
  };
}

export function getRakutenConfig(): RakutenConfig | null {
  const { RAKUTEN_CLIENT_ID, RAKUTEN_CLIENT_SECRET, RAKUTEN_SID } =
    getServerEnv();
  if (!RAKUTEN_CLIENT_ID || !RAKUTEN_CLIENT_SECRET || !RAKUTEN_SID) {
    return null;
  }
  return {
    clientId: RAKUTEN_CLIENT_ID,
    clientSecret: RAKUTEN_CLIENT_SECRET,
    sid: RAKUTEN_SID,
  };
}
