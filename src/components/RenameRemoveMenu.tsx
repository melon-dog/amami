import { Separator } from "@amami/components";

import {
  MENU_ICON_CLASSES,
  PopoverMenu,
  PopoverMenuItem,
} from "./PopoverMenu";
import { ExternalLinkIcon, EyeSlashIcon, PenIcon, TrashIcon } from "../assets/icons";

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
  const hasSetupActions = Boolean(
    onShareReadyJson ||
    onContinueSetup ||
    signMultisigRequest ||
    onManageKeyring ||
    onUpgradeToStateful
  );
  const hasVisibilityActions = Boolean(onHide || onRemove);

  return (
    <div className="flex items-center">
      <PopoverMenu placement="bottom-end">
        <PopoverMenuItem
          icon={<PenIcon className={MENU_ICON_CLASSES} />}
          label="Rename"
          onClick={onRename}
        />
        {onViewOnTzkt && (
          <PopoverMenuItem
            icon={<ExternalLinkIcon className={MENU_ICON_CLASSES} />}
            label="View on TzKT"
            onClick={onViewOnTzkt}
            testId="popover-view-on-tzkt"
          />
        )}
        {onShowAccountInfo && (
          <PopoverMenuItem label="Public info" onClick={onShowAccountInfo} />
        )}
        {hasSetupActions && <Separator className="mbs-1 mbe-1" />}
        {onShareReadyJson && (
          <PopoverMenuItem
            label="Final proof"
            onClick={onShareReadyJson}
            testId="popover-share-ready-json"
          />
        )}
        {onContinueSetup && (
          <PopoverMenuItem
            label="Continue setup"
            onClick={onContinueSetup}
            testId="popover-continue-setup"
          />
        )}
        {signMultisigRequest && (
          <PopoverMenuItem
            disabled={signMultisigRequest.disabled}
            label="Sign request"
            onClick={signMultisigRequest.onClick}
            testId="popover-sign-multisig-request"
            title={signMultisigRequest.disabled ? signMultisigRequest.hint : undefined}
          />
        )}
        {onManageKeyring && (
          <PopoverMenuItem
            label="Manage keyring"
            onClick={onManageKeyring}
            testId="popover-manage-keyring"
          />
        )}
        {onUpgradeToStateful && (
          <PopoverMenuItem
            label="Upgrade account"
            onClick={onUpgradeToStateful}
            testId="popover-upgrade-stateful"
          />
        )}
        {hasVisibilityActions && <Separator className="mbs-1 mbe-1" />}
        {onHide && (
          <PopoverMenuItem
            icon={<EyeSlashIcon className={MENU_ICON_CLASSES} />}
            label="Hide"
            onClick={onHide}
            testId="popover-hide"
          />
        )}
        {onRemove && (
          <PopoverMenuItem
            icon={<TrashIcon className={MENU_ICON_CLASSES} />}
            label="Remove"
            onClick={onRemove}
            testId="popover-remove"
            tone="danger"
          />
        )}
      </PopoverMenu>
    </div>
  );
};
