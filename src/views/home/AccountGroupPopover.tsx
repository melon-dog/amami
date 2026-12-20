import { PlusIcon } from "../../assets/icons";
import { TrashIcon } from "../../assets/icons/Trash";
import {
  MENU_ICON_CLASSES,
  PopoverMenu,
  PopoverMenuItem,
} from "../../components/PopoverMenu";

export const AccountGroupPopover = ({
  onRemove,
  onCreate,
}: {
  onRemove: () => void;
  onCreate?: () => void;
}) => (
  <PopoverMenu placement="bottom-end">
    <PopoverMenuItem
      icon={<TrashIcon className={MENU_ICON_CLASSES} />}
      label="Remove"
      onClick={onRemove}
      testId="popover-remove"
      tone="danger"
    />
    {onCreate && (
      <PopoverMenuItem
        icon={<PlusIcon className={MENU_ICON_CLASSES} />}
        label="Create"
        onClick={onCreate}
        separated
      />
    )}
  </PopoverMenu>
);
