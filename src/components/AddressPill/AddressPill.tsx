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

export const AddressPill = memo(
  ({
    address: rawAddress,
    mode = "default",
    onRemove,
    className,
    ...props
  }: {
    address: Address | TzktAlias;
    mode?: AddressPillMode;
    onRemove?: () => void;
  } & ComponentProps<"div">) => {
    const { isPopoverOpen, showIcons, addressKind, addressAlias, address, onClick } =
      useAddressPill({ mode, rawAddress });

    return (
      <div data-testid="address-pill" {...props} className={cn("max-inline-max", className)}>
        <div
          className="
            flex items-center rounded-lg bg-(--pill-bg) px-1
            [--pill-bg:var(--color-gray-500)]
            [--pill-icon:var(--color-gray-450)]
            [--pill-text:var(--color-gray-300)]
            hover:[--pill-bg:var(--color-gray-450)]
            hover:[--pill-icon:var(--color-gray-400)]
            hover:[--pill-text:var(--color-gray-200)]
          "
          style={
            isPopoverOpen
              ? ({
                  "--pill-bg": "var(--color-green)",
                  "--pill-icon": "var(--color-gray-300)",
                  "--pill-text": "white",
                } as CSSProperties)
              : undefined
          }
        >
          {showIcons && (
            <LeftIcon
              className="ms-1 block-4 inline-4"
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
                  focus:shadow-[none]
                "
                onClick={e => e.stopPropagation()}
                unstyled
              >
                <AddressPillText
                  className="mx-1 cursor-pointer text-sm"
                  addressKind={addressKind}
                  alias={addressAlias}

                  data-testid="address-pill-text"
                  showPkh={!showIcons}
                  style={{ color: "var(--pill-text)" }}
                />
                <div className="hidden" data-testid="address-pill-raw-address">
                  {addressKind.pkh}
                </div>
              </Button>
            </Popover.Trigger>
            <Popover.Positioner>
              <Popover.Content className="bg-white max-inline-max">
                <Popover.Arrow className="bg-white" />
                <Popover.Body>
                  <p className="text-sm text-black">Copied!</p>
                </Popover.Body>
              </Popover.Content>
            </Popover.Positioner>
          </Popover.Root>
          {showIcons && address.type !== "smart_rollup" && (
            <RightIcon
              className="me-1 cursor-pointer stroke-gray-300"
              addressKind={addressKind}
              data-testid="address-pill-right-icon"
              onRemove={onRemove}
            />
          )}
        </div>
      </div>
    );
  }
);
