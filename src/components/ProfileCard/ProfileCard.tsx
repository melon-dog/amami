import { type ReactNode } from "react";
import { parsePkh } from "@amami/tezos";

import { BlurredIdenticon } from "../BlurredIdenticon";
import { CopyableAddress } from "../CopyableText";
import { Identicon } from "../Identicon";

export const ProfileCard = ({
  name,
  pkh,
  rightElement,
}: {
  name: string;
  pkh: string;
  rightElement: ReactNode;
}) => {
  const address = parsePkh(pkh);

  return (
    <div
      className="
        relative z-2 flex flex-col overflow-hidden rounded-lg bg-card p-4
        shadow-xs outline-0 -outline-offset-1 outline-primary/50
        hover:outline-1
      "
      data-testid="contact-row"
    >
      <BlurredIdenticon address={address} className="rounded-lg" />
      <div className="relative z-10 flex items-center gap-3 min-inline-0">
        <Identicon address={address} identiconSize={48} />
        <div className="
          flex flex-1 items-center justify-between gap-3 min-inline-0
        ">
          <div className="min-inline-0" data-testid="contact-row-name">
            <h2 className="truncate text-sm font-semibold">{name}</h2>
            <div className="
              min-inline-0
              [&_p]:break-all
            " data-testid="contact-row-pkh">
              <CopyableAddress
                copyIconSize={16}
                formatAddress={false}
                pkh={pkh}
                textClassName="font-mono text-xs text-text-subtle"
                truncateLength={pkh.length}
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-4">
            {rightElement}
          </div>
        </div>
      </div>
    </div>
  );
};
