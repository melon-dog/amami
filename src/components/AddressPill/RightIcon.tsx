import { type AddressKind, KNOWN_ADDRESS_TYPES, useDynamicModalActions } from "@amami/components";
import { useAddressExistsInContacts } from "@amami/state";
import { type IconProps } from "../../assets/icons/types";
import { memo } from "react";

import { AddContactIcon, XMarkIcon } from "../../assets/icons";
import { UpsertContactModal } from "../UpsertContactModal";

export const RightIcon = memo(
  ({
    addressKind: { type, pkh },
    onRemove,
    className,
    ...rest
  }: { addressKind: AddressKind; onRemove?: () => void } & IconProps) => {
    const addressExistsInContacts = useAddressExistsInContacts();
    const { openWith } = useDynamicModalActions();

    if (onRemove) {
      return (
        <XMarkIcon onClick={onRemove} {...rest} className={`
          cursor-pointer transition-colors duration-150
          ${className ?? ""}
        `} />
      );
    }

    if (KNOWN_ADDRESS_TYPES.includes(type) || addressExistsInContacts(pkh)) {
      return null;
    }

    return (
      <AddContactIcon
        className={`
          cursor-pointer transition-colors duration-150 block-4 inline-4
          ${className ?? ""}
        `}
        data-testid="add-contact-icon"
        onClick={() => openWith(<UpsertContactModal contact={{ name: "", pkh }} />)}
        {...rest}
      />
    );
  }
);
