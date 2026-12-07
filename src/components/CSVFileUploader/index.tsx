import { Button, useDynamicModalActions } from "@amami/components";

import { CSVFileUploadForm } from "./CSVFileUploadForm";
import { FileArrowDownIcon } from "../../assets/icons";

export const CSVFileUploader = () => {
  const { openWith } = useDynamicModalActions();
  return (
    <Button onClick={() => openWith(<CSVFileUploadForm />)} variant="CTAWithIcon">
      <p className="me-1 text-sm">Load CSV file</p>
      <FileArrowDownIcon stroke="currentcolor" />
    </Button>
  );
};
