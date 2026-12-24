import { type PermissionScope } from "@tezos-x/octez.connect-wallet";

import { memo } from "react";

import { CheckmarkIcon } from "../../assets/icons";
import { permissionScopeLabel } from "./permission-scopes";

export const PermissionScopeList = memo(function PermissionScopeList({
  className,
  scopes,
}: {
  className?: string;
  scopes: PermissionScope[];
}) {
  const uniqueScopes = Array.from(new Set(scopes));

  if (uniqueScopes.length === 0) {
    return null;
  }

  return (
    <section className={className}>
      <h3 className="text-sm font-semibold">This app will be able to:</h3>
      <ul className="mbs-2 flex flex-col gap-1.5">
        {uniqueScopes.map(scope => (
          <li className="flex items-center gap-2 text-sm text-text-muted" key={scope}>
            <CheckmarkIcon className="shrink-0 block-4.5 inline-4.5" />
            {permissionScopeLabel(scope)}
          </li>
        ))}
      </ul>
    </section>
  );
});
