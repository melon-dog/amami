import { Button, Separator } from "@amami/components";

import { PopoverMenu } from "./PopoverMenu";
import { PenIcon, TrashIcon } from "../assets/icons";

export const RenameRemoveMenu = ({
  onRename,
  onRemove,
}: {
  onRename: () => void;
  onRemove?: () => void;
}) => (
  <div className="flex items-center">
    <PopoverMenu placement="bottom-end">
      <div className="py-0">
        <Button onClick={onRename} style={{ height: onRemove ? "24px" : "28px" }} variant="popover">
          <div className="flex items-center">
            <p className="me-1">Rename</p>
            <PenIcon className="stroke-inherit block-4.5 inline-4.5" />
          </div>
        </Button>
        {onRemove && (
          <>
            <Separator className="my-1" />
            <Button data-testid="popover-remove" onClick={onRemove} variant="popover">
              <div className="flex items-center">
                <p className="me-1">Remove</p>
                <TrashIcon className="stroke-inherit block-4.5 inline-4.5" />
              </div>
            </Button>
          </>
        )}
      </div>
    </PopoverMenu>
  </div>
);
