import { CloseDrawerButton } from "../../components/CloseDrawerButton";

/** Shared header for the settings drawers: title on the left, close on the right. */
export const SettingsDrawerHeader = ({
  onClose,
  title,
}: {
  onClose: () => void;
  title: string;
}) => (
  <div className="flex items-center justify-between gap-3 pbe-6">
    <h2 className="text-xl font-semibold">{title}</h2>
    <CloseDrawerButton onClose={onClose} />
  </div>
);
