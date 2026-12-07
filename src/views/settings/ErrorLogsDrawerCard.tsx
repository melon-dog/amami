import { errorsActions, useAppSelector } from "@amami/state";
import { type ErrorContext } from "@amami/utils";
import { Button, Drawer, Portal, Separator, useDisclosure } from "@amami/components";

import { nanoid } from "@reduxjs/toolkit";
import { useDispatch } from "react-redux";

import { OutlineExclamationCircleIcon } from "../../assets/icons";
import { SettingsCardWithDrawerIcon } from "../../components/ClickableCard";
import { DrawerTopButtons } from "../../components/DrawerTopButtons";

export const ErrorLogsDrawerCard = () => {
  const { open, onClose: closeDrawer, onOpen } = useDisclosure();

  return (
    <>
      <SettingsCardWithDrawerIcon left="Error Logs" isSelected={open} onClick={onOpen} />
      <Drawer.Root
        onOpenChange={e => {
          if (!e.open) {
            closeDrawer();
          }
        }}
        open={open}
        placement="end"
        preventScroll={false}
      >
        <Portal>
          <Drawer.Backdrop />
          <Drawer.Positioner>
            <Drawer.Content>
              <Drawer.Body>
                <DrawerTopButtons onClose={closeDrawer} />
                <ErrorLogsDrawerBody />
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>
    </>
  );
};

const ErrorLogsDrawerBody = () => {
  const errors = [...useAppSelector(s => s.errors)].reverse();
  const dispatch = useDispatch();

  const clearErrors = () => dispatch(errorsActions.reset());

  return (
    <div className="flex flex-col block-full">
      <div className="mbe-5 flex items-center justify-between block-12.5">
        <h2 className="text-xl font-semibold">Error Logs</h2>

        <div>
          <a
            download="AmamiErrorLogs.json"
            href={`data:application/json;charset=utf-8,${encodeURIComponent(
              JSON.stringify(errors)
            )}`}
          >
            <Button variant="tertiary">Download error logs</Button>
          </a>
          <Button className="ms-2" onClick={clearErrors} variant="warning">
            Clear All
          </Button>
        </div>
      </div>
      {errors.map(error => (
        <ErrorLogRow key={nanoid()} errorLog={error} />
      ))}
    </div>
  );
};

const ErrorLogRow = ({ errorLog }: { errorLog: ErrorContext }) => (
  <>
    <Separator className="my-1" />
    <div className="flex justify-between py-3">
      <div className="flex">
        <OutlineExclamationCircleIcon className="me-2 mbs-px" />
        <div className="flex flex-col">
          <h2 className="text-sm font-semibold break-all">{errorLog.description}</h2>
          <p className="text-sm text-gray-400">{errorLog.timestamp}</p>
        </div>
      </div>
    </div>
  </>
);
