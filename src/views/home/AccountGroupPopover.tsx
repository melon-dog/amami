import { Button, Separator } from "@amami/components";

import { PlusIcon } from "../../assets/icons";
import { TrashIcon } from "../../assets/icons/Trash";
import { PopoverMenu } from "../../components/PopoverMenu";

export const AccountGroupPopover = ({
  onRemove,
  onCreate,
}: {
  onRemove: () => void;
  onCreate?: () => void;
}) => (
  <PopoverMenu placement="bottom-end">
    <div className="py-0">
      <Button
        data-testid="popover-remove"
        onClick={onRemove}
        style={{ height: onCreate ? "24px" : "28px" }}
        variant="popover"
      >
        <div className="flex flex-1 items-center justify-between">
          <p className="me-1">Remove</p>
          <TrashIcon className="stroke-inherit block-4.5 inline-4.5" />
        </div>
      </Button>
      {onCreate && (
        <>
          <Separator className="my-1" />
          <Button onClick={onCreate} variant="popover">
            <div className="flex flex-1 items-center justify-between">
              <p className="me-1">Create</p>
              <PlusIcon className="stroke-inherit block-4.5 inline-4.5" />
            </div>
          </Button>
        </>
      )}
    </div>
  </PopoverMenu>
);
