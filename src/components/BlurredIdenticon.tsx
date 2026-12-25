import { cn } from "@amami/components";
import { type Address } from "@amami/tezos";

import { Identicon } from "./Identicon";

/** Blurred, masked identicon wash used behind account and contact cards. */
export const BlurredIdenticon = ({
  address,
  className,
}: {
  address: Address;
  className?: string;
}) => (
  <div
    aria-hidden="true"
    className={cn(
      `
        pointer-events-none absolute inset-s-0 inset-bs-0 z-0 overflow-hidden
        block-32 inline-32
      `,
      className
    )}
    style={{
      filter: "blur(20px)",
      maskImage: "radial-gradient(circle at 0% 0%, black 0%, transparent 70%)",
      opacity: 0.4,
    }}
  >
    <Identicon address={address} identiconSize={96} stretch />
  </div>
);
