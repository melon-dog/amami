import { useState } from "react";

import { ChevronDownIcon } from "../../assets/icons/ChevronDown";
import { DownloadIcon } from "../../assets/icons/Download";
import { MAKI_BRAND_COLOR, MakiIcon } from "../../assets/icons/Maki";
import { AppVersion, Button, ButtonLink, Popover } from "../web-ui";
import { DOWNLOADS_PATH } from "./downloads-page/constants";
import { GUIDE_LINKS } from "./navigation";

const GUIDE_LINK_CLASSES = `
  rounded-md px-2.5 py-1.5 text-sm text-text-muted
  motion-safe:transition-colors motion-safe:duration-150
  hover:bg-surface-highlight hover:text-text
`;

const GuidesMenu = () => {
  const [open, setOpen] = useState(false);

  return (
    <Popover.Root onOpenChange={({ open }) => setOpen(open)} open={open}>
      <Popover.Trigger asChild>
        <Button
          aria-haspopup="menu"
          rightIcon={<ChevronDownIcon className="block-3.5 inline-3.5" stroke="currentColor" />}
          size="sm"
          variant="ghost"
        >
          Guides
        </Button>
      </Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content className="p-2">
          <nav aria-label="Guides" className="flex flex-col gap-0.5">
            {GUIDE_LINKS.map(({ href, label }) => (
              <a className={GUIDE_LINK_CLASSES} href={href} key={href} onClick={() => setOpen(false)}>
                {label}
              </a>
            ))}
          </nav>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
};

export const WebHeader = () => (
  <header className="
    sticky inset-bs-0 z-40 border-be border-border bg-canvas/85 backdrop-blur-md
  ">
    <div className="
      mx-auto flex items-center justify-between gap-4 px-6 block-22
      max-inline-280
    ">
      <div className="flex items-end gap-2.5">
        <a
          className="
            flex items-end gap-2.5 transition-opacity
            hover:opacity-80
          "
          href="/"
        >
          <MakiIcon
            aria-hidden="true"
            className="block-9.5 inline-9.5"
            fishColor={MAKI_BRAND_COLOR}
          />
          <span className="
            font-mono text-2xl leading-none font-light tracking-widest text-text
            uppercase
          ">
            Amami
          </span>
        </a>
        <AppVersion className="text-xs text-text-subtle" short />
      </div>

      <nav aria-label="Main" className="flex items-center gap-2">
        <div className="
          hidden items-center gap-1
          sm:gap-2
          md:flex
        ">
          <ButtonLink href="/#features" size="sm" variant="ghost">
            Features
          </ButtonLink>
          <ButtonLink href={DOWNLOADS_PATH} size="sm" variant="ghost">
            Downloads
          </ButtonLink>
          <GuidesMenu />
        </div>
        <ButtonLink
          href={DOWNLOADS_PATH}
          leftIcon={<DownloadIcon className="block-4 inline-4" stroke="currentColor" />}
          size="sm"
          variant="primary"
        >
          Download
        </ButtonLink>
      </nav>
    </div>
  </header>
);
