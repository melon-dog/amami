import { MAKI_BRAND_COLOR, MakiIcon } from "../../assets/icons/Maki";
import { Capsule, Separator, cn } from "../web-ui";
import { PREVIEW_NAV } from "./walletPreviewData";

export const PreviewSidebar = () => (
  <div className="
    hidden flex-col justify-between bg-surface p-5
    sm:flex
  ">
    <div>
      <div className="flex items-center gap-2.5">
        <MakiIcon aria-hidden="true" className="block-8 inline-8" fishColor={MAKI_BRAND_COLOR} />
        <span className="
          font-mono text-lg leading-none font-light tracking-widest text-text
          uppercase
        ">
          Amami
        </span>
      </div>
      <Separator className="mbs-4 mbe-4" />
      <div className="mbe-4">
        <Capsule className="
          inline-flex items-center rounded-md border border-border-strong px-2.5
          py-1
        ">
          mainnet
        </Capsule>
      </div>
      <div className="mbe-5">
        <p className="mbe-1 text-xs tracking-wide text-text-subtle uppercase">Balance</p>
        <p className="text-sm font-semibold text-text">1,473.174635 ꜩ</p>
        <p className="mbs-0.5 text-xs text-text-subtle">$1,296.39</p>
      </div>
      <div className="space-y-1">
        {PREVIEW_NAV.map(item => (
          <div
            className={cn(
              `
                relative mbe-0.5 flex items-center justify-start px-3 py-2
                text-xs
                motion-safe:transition-colors motion-safe:duration-150
              `,
              item.active
                ? "rounded-e-md bg-surface-raised font-medium text-text"
                : "rounded-md bg-transparent text-text-muted"
            )}
            key={item.label}
          >
            {item.active && (
              <span
                aria-hidden="true"
                className="
                  absolute inset-s-0 inset-bs-0 bg-primary block-full inline-0.5
                "
              />
            )}
            {item.icon}
            <span className="ms-2.5">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);
