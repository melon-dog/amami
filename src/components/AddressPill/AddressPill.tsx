import {
  type AddressPillMode,
  AddressPillText,
  Button,
  Popover,
  cn,
  useAddressPill,
} from "@amami/components";
import { type Address } from "@amami/tezos";
import { type TzktAlias } from "@amami/tzkt";

import { type CSSProperties, type ComponentProps, memo } from "react";

import { LeftIcon } from "./LeftIcon";
import { RightIcon } from "./RightIcon";
import { CopiedNotice } from "../CopiedNotice";

export const AddressPill = memo(
  ({
    address: rawAddress,
    mode = "default",
    onRemove,
    className,
    pkhDisplayLength,
    ...props
  }: {
    address: Address | TzktAlias;
    mode?: AddressPillMode;
    onRemove?: () => void;
    pkhDisplayLength?: number;
  } & ComponentProps<"div">) => {
    const { isPopoverOpen, showIcons, addressKind, addressAlias, address, onClick } =
      useAddressPill({ mode, rawAddress });

    return (
      <div data-testid="address-pill" {...props} className={cn("max-inline-max", className)}>
        <div
          className="
            flex items-center rounded-md border border-border bg-(--pill-bg)
            px-1 transition-colors duration-150
            [--pill-bg:var(--color-surface-highlight)]
            [--pill-icon:var(--color-text-subtle)]
            [--pill-text:var(--color-text)]
            hover:[--pill-icon:var(--color-primary-light)]
            hover:[--pill-text:var(--color-primary-light)]
          "
          style={
            isPopoverOpen
              ? ({
                "--pill-bg":
                  "color-mix(in srgb, var(--color-primary) 18%, var(--color-canvas))",
                "--pill-icon": "var(--color-primary-light)",
                "--pill-text": "var(--color-primary-light)",
              } as CSSProperties)
              : undefined
          }
        >
          {showIcons && (
            <LeftIcon
              className="ms-1 transition-colors duration-150 block-4 inline-4"
              stroke="var(--pill-icon)"
              addressKind={addressKind}
              data-testid="address-pill-left-icon"
            />
          )}

          <Popover.Root
            autoFocus={false}
            onOpenChange={e => {
              if (e.open) {
                void onClick();
              }
            }}
            open={isPopoverOpen}
            positioning={{ placement: "bottom" }}
          >
            <Popover.Trigger asChild>
              <Button
                className="
                  block-6
                  focus-visible:outline-2 focus-visible:outline-offset-2
                  focus-visible:outline-primary
                "
                onClick={e => e.stopPropagation()}
                unstyled
              >
                <AddressPillText
                  className="mx-1 transition-colors duration-150"
                  addressKind={addressKind}
                  alias={addressAlias}
                  data-testid="address-pill-text"
                  pkhDisplayLength={pkhDisplayLength}
                  showPkh={!showIcons}
                  style={{ color: "var(--pill-text)" }}
                />
                <div className="hidden" data-testid="address-pill-raw-address">
                  {addressKind.pkh}
                </div>
              </Button>
            </Popover.Trigger>
            <Popover.Positioner>
              <CopiedNotice />
            </Popover.Positioner>
          </Popover.Root>
          {showIcons && address.type !== "smart_rollup" && (
            <RightIcon
              className="me-1"
              addressKind={addressKind}
              data-testid="address-pill-right-icon"
              onRemove={onRemove}
              stroke="var(--pill-icon)"
            />
          )}
        </div>
      </div>
    );
  }
);
