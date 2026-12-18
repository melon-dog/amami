import { useDynamicModalActions } from "@amami/components";
import { SettingsButtonRow } from "../SettingsRows";
import { ChevronRightIcon } from "../../assets/icons";
import { RescueKeyImportModal } from "./RescueKeyImportModal";

export const RescueKeyImportCard = () => {
  const { openWith } = useDynamicModalActions();

  return (
    <SettingsButtonRow
      data-testid="rescue-key-import-card"
      onClick={() => openWith(<RescueKeyImportModal />, { size: "md" })}
    >
      <div className="flex items-center gap-2 text-gray-200">
        <span className="text-sm font-semibold">Import key backup</span>
      </div>
      <ChevronRightIcon className="block-4 inline-4" />
    </SettingsButtonRow>
  );
};
