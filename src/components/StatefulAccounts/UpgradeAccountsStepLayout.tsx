import { Dialog, cn } from "@amami/components";
import { type ComponentProps, type ReactNode } from "react";

/**
 * Shared layout for the upgrade wizard steps: a scrollable body in the middle
 * and an action footer pinned to the bottom of the modal. Mirrors the
 * SelectApprovers layout (`Dialog.Content` in a column, body `flex-1`, footer
 * `shrink-0`), optionally inside a form.
 */
export const UpgradeAccountsStepLayout = ({
  children,
  footer,
  onSubmit,
  bodyClassName,
}: {
  children: ReactNode;
  footer?: ReactNode;
  onSubmit?: ComponentProps<"form">["onSubmit"];
  bodyClassName?: string;
}) => {
  const content = (
    <>
      <Dialog.Body
        className={cn(
          "flex-1 overflow-x-hidden overflow-y-auto min-block-0",
          bodyClassName ?? "pe-6"
        )}
      >
        {children}
      </Dialog.Body>
      {footer && <Dialog.Footer className="shrink-0">{footer}</Dialog.Footer>}
    </>
  );

  return onSubmit ? (
    <form
      className="flex flex-1 flex-col min-block-0"
      onSubmit={onSubmit}
    >
      {content}
    </form>
  ) : (
    <div className="flex flex-1 flex-col min-block-0">{content}</div>
  );
};
