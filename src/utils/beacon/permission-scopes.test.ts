import { PermissionScope } from "@tezos-x/octez.connect-wallet";

import { permissionScopeLabel } from "./permission-scopes";

describe("permissionScopeLabel", () => {
  it("translates every known scope", () => {
    expect(permissionScopeLabel(PermissionScope.OPERATION_REQUEST)).toBe(
      "Request transaction approvals"
    );
    expect(permissionScopeLabel(PermissionScope.SIGN)).toBe("Sign messages");
    expect(permissionScopeLabel(PermissionScope.ENCRYPT)).toBe("Encrypt and decrypt data");
    expect(permissionScopeLabel(PermissionScope.NOTIFICATION)).toBe("Send notifications");
    expect(permissionScopeLabel(PermissionScope.THRESHOLD)).toBe(
      "Sign transactions below a threshold"
    );
  });

  it("falls back to the raw scope for unknown values", () => {
    expect(permissionScopeLabel("unknown" as PermissionScope)).toBe("unknown");
  });
});
