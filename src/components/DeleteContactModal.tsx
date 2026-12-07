import { Button, Dialog, useDynamicModalContext } from "@amami/components";
import { type Contact } from "@amami/core";
import { contactsActions, useAppDispatch } from "@amami/state";

import { type FC } from "react";

import { CopyableAddress } from "./CopyableText";

/**
 * Modal used for deleting existing contact.
 *
 * @param contact - contact that will be deleted.
 */

export const DeleteContactModal: FC<{
  contact: Contact;
}> = ({ contact }) => {
  const dispatch = useAppDispatch();
  const { onClose } = useDynamicModalContext();
  const onDeleteContact = () => {
    dispatch(contactsActions.remove(contact.pkh));
    onClose();
  };
  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Header className="mbe-2.5 text-center">Delete Contact</Dialog.Header>
        <Dialog.CloseTrigger aria-label="Close" />
        <Dialog.Body>
          <div className="flex flex-col items-center justify-between">
            <p className="text-sm text-gray-400">Are you sure you want to delete this contact?</p>
            <div className="mbs-5">
              <h2 className="mbe-3 text-center text-base font-semibold">{contact.name}</h2>
              <CopyableAddress pkh={contact.pkh} />
            </div>
          </div>
        </Dialog.Body>

        <Dialog.Footer>
          <div className="inline-full">
            <Button className="mbe-2 inline-full" onClick={onDeleteContact} variant="warning">
              Delete Contact
            </Button>
          </div>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
