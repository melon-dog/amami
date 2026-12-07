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

import { type ComponentProps, memo } from "react";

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
    const {
      isPopoverOpen,
      showIcons,
      addressKind,
      addressAlias,
      address,
      onClick,
      elementRef,
      isMouseHover,
      setIsMouseHover,
    } = useAddressPill({ mode, rawAddress });

    let bgColor, iconColor, textColor;

    if (isPopoverOpen) {
      bgColor = "var(--color-green)";
      iconColor = "var(--color-gray-300)";
      textColor = "white";
    } else if (isMouseHover) {
      bgColor = "var(--color-gray-450)";
      iconColor = "var(--color-gray-400)";
      textColor = "var(--color-gray-200)";
    } else {
      bgColor = "var(--color-gray-500)";
      iconColor = "var(--color-gray-450)";
      textColor = "var(--color-gray-300)";
    }

    return (
      <div data-testid="address-pill" {...props} className={cn("max-inline-max", className)}>
        <div
          className="flex items-center rounded-lg px-1"
          ref={elementRef}
          onMouseEnter={() => setIsMouseHover(true)}
          onMouseLeave={() => setIsMouseHover(false)}
          style={{ background: bgColor }}
        >
          {showIcons && (
            <LeftIcon
              className="ms-1 block-4 inline-4"
              stroke={iconColor}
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
                  style={{ color: textColor }}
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
