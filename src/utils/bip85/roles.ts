/** BIP85 numbers the subkeys from zero. The primary key has no suffix. */
export const GPG_SUBKEYS = ["encrypt", "authenticate", "sign"] as const;
export const GPG_ROLES = ["certify", ...GPG_SUBKEYS] as const;
