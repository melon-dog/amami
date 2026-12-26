import { type ReactNode } from "react";

import { AppleIcon } from "../../../assets/icons/Apple";
import { DownloadIcon } from "../../../assets/icons/Download";
import { LinuxIcon } from "../../../assets/icons/Linux";
import { WindowsIcon } from "../../../assets/icons/Windows";
import { ButtonLink } from "../../web-ui";
import { type DownloadPlatform, type LatestReleaseDownloads } from "../downloads";
import { getDownloadGroups } from "./download-groups";

const PLATFORM_ICONS: Record<DownloadPlatform, ReactNode> = {
  linux: <LinuxIcon aria-hidden="true" className="block-5 inline-5" stroke="currentColor" />,
  macos: <AppleIcon aria-hidden="true" className="block-5 inline-5" stroke="currentColor" />,
  windows: <WindowsIcon aria-hidden="true" className="block-5 inline-5" stroke="currentColor" />,
};

export const DownloadsList = ({ links }: { links: LatestReleaseDownloads }) => (
  <div className="flex flex-col gap-4">
    {getDownloadGroups(links).map(group => (
      <section className="rounded-xl border border-border bg-black/40 p-5" key={group.id}>
        <div className="flex items-center gap-3">
          <div className="
            flex shrink-0 items-center justify-center rounded-lg
            bg-surface-raised text-text block-10 inline-10
          ">
            {PLATFORM_ICONS[group.id]}
          </div>
          <div>
            <h2 className="text-base font-semibold text-text">{group.title}</h2>
            <p className="text-xs text-text-muted">{group.description}</p>
          </div>
        </div>

        <ul className="mbs-5 flex flex-col divide-y divide-border">
          {group.packages.map(download => (
            <li
              className="
                flex flex-col gap-3 pbs-3 pbe-3
                first:pbs-0
                last:pbe-0
                sm:flex-row sm:items-center sm:justify-between
              "
              key={download.key}
            >
              <div className="min-inline-0">
                <p className="text-sm font-medium text-text">{download.label}</p>
                <p className="mbs-1 text-xs text-text-muted">{download.description}</p>
                <p className="
                  mbs-1 font-mono text-xs break-all text-text-subtle
                ">
                  {download.fileName}
                </p>
              </div>
              <ButtonLink
                aria-label={`Download ${download.label}`}
                className="shrink-0"
                href={download.href}
                leftIcon={
                  <DownloadIcon
                    aria-hidden="true"
                    className="block-4 inline-4"
                    stroke="currentColor"
                  />
                }
                size="sm"
                variant="primary"
              >
                Download
              </ButtonLink>
            </li>
          ))}
        </ul>
      </section>
    ))}
  </div>
);
