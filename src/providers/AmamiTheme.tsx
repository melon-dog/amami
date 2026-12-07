import { ToastProvider } from "@amami/utils";

import { Toaster } from "../components/ui/toaster";
import { useToast } from "../hooks/useToast";

export const AmamiTheme = (props: any) => {
  const toast = useToast();

  return (
    <ToastProvider toast={toast}>
      {props.children}
      <Toaster />
    </ToastProvider>
  );
};
