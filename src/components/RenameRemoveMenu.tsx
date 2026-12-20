import { Button, Separator } from "@amami/components";
import { type ReactElement } from "react";

import { PopoverMenu } from "./PopoverMenu";
import { ExternalLinkIcon, EyeSlashIcon, PenIcon, TrashIcon } from "../assets/icons";

const ICON_CLASSES = "stroke-inherit block-4.5 inline-4.5";

export type SignMultisigRequestAction = {
  onClick: () => void;
  disabled?: boolean;
  hint?: string;
};

export const RenameRemoveMenu = ({
  onRename,
  onRemove,
  onHide,
  onShowAccountInfo,
  onShareReadyJson,
  onContinueSetup,
  signMultisigRequest,
  onManageKeyring,
  onUpgradeToStateful,
  onViewOnTzkt,
}: {
  onRename: () => void;
  onRemove?: () => void;
  onHide?: () => void;
  onShowAccountInfo?: () => void;
  onShareReadyJson?: () => void;
  onContinueSetup?: () => void;
  signMultisigRequest?: SignMultisigRequestAction;
  onManageKeyring?: () => void;
  onUpgradeToStateful?: () => void;
  onViewOnTzkt?: () => void;
}) => {
  const itemHeight =
    onRemove ||
    onHide ||
    onShowAccountInfo ||
    onShareReadyJson ||
    onContinueSetup ||
    signMultisigRequest ||
    onManageKeyring ||
    onUpgradeToStateful ||
    onViewOnTzkt
      ? "24px"
      : "28px";

  return (
    <div className="flex items-center">
      <PopoverMenu placement="bottom-end">
        <div className="py-0">
          <MenuItem
            height={itemHeight}
            icon={<PenIcon className={ICON_CLASSES} />}
            label="Rename"
            onClick={onRename}
          />
          {onViewOnTzkt && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                icon={<ExternalLinkIcon className={ICON_CLASSES} />}
                label="View on TzKT"
                onClick={onViewOnTzkt}
                testId="popover-view-on-tzkt"
              />
            </>
          )}
          {onShowAccountInfo && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                label="Public info"
                onClick={onShowAccountInfo}
              />
            </>
          )}
          {onShareReadyJson && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                label="Final proof"
                onClick={onShareReadyJson}
                testId="popover-share-ready-json"
              />
            </>
          )}
          {onContinueSetup && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                label="Continue setup"
                onClick={onContinueSetup}
                testId="popover-continue-setup"
              />
            </>
          )}
          {signMultisigRequest && (
            <>
              <Separator className="my-1" />
              <MenuItem
                disabled={signMultisigRequest.disabled}
                height={itemHeight}
                label="Sign request"
                onClick={signMultisigRequest.onClick}
                testId="popover-sign-multisig-request"
                title={signMultisigRequest.disabled ? signMultisigRequest.hint : undefined}
              />
            </>
          )}
          {onManageKeyring && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                label="Manage keyring"
                onClick={onManageKeyring}
                testId="popover-manage-keyring"
              />
            </>
          )}
          {onUpgradeToStateful && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                label="Upgrade account"
                onClick={onUpgradeToStateful}
                testId="popover-upgrade-stateful"
              />
            </>
          )}
          {onHide && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                icon={<EyeSlashIcon className={ICON_CLASSES} />}
                label="Hide"
                onClick={onHide}
                testId="popover-hide"
              />
            </>
          )}
          {onRemove && (
            <>
              <Separator className="my-1" />
              <MenuItem
                height={itemHeight}
                icon={<TrashIcon className={ICON_CLASSES} />}
                label="Remove"
                onClick={onRemove}
                testId="popover-remove"
              />
            </>
          )}
        </div>
      </PopoverMenu>
    </div>
  );
};

const MenuItem = ({
  label,
  icon,
  onClick,
  height,
  testId,
  disabled = false,
  title,
}: {
  label: string;
  icon?: ReactElement;
  onClick: () => void;
  height: string;
  testId?: string;
  disabled?: boolean;
  title?: string;
}) => (
  <Button
    className={disabled ? "disabled:pointer-events-none" : undefined}
    data-testid={testId}
    disabled={disabled}
    onClick={onClick}
    style={{ height }}
    title={title}
    variant="popover"
  >
    <div className="flex items-center">
      <p className={icon ? "me-1" : ""}>{label}</p>
      {icon}
    </div>
  </Button>
);
