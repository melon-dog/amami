import { PermissionScope } from "@tezos-x/octez.connect-wallet";

const PERMISSION_SCOPE_LABELS = new Map<PermissionScope, string>([
  [PermissionScope.OPERATION_REQUEST, "Request transaction approvals"],
  [PermissionScope.SIGN, "Sign messages"],
  [PermissionScope.ENCRYPT, "Encrypt and decrypt data"],
  [PermissionScope.NOTIFICATION, "Send notifications"],
  [PermissionScope.THRESHOLD, "Sign transactions below a threshold"],
]);

export const permissionScopeLabel = (scope: PermissionScope): string =>
  PERMISSION_SCOPE_LABELS.get(scope) ?? scope;
