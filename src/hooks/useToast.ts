import { toaster } from "../components/ui/toaster";

type ToastStatus = "success" | "error" | "warning" | "info" | "loading";

export type ToastOptions = {
  id?: string;
  title?: string;
  description?: string;
  status?: ToastStatus;
  duration?: number | null;
  isClosable?: boolean;
  [key: string]: unknown;
};

type ToastFunction = ((options: ToastOptions) => string) & {
  close: (id?: string) => void;
  closeAll: () => void;
  update: (id: string, options: ToastOptions) => string;
  isActive: (id: string) => boolean;
  show: ToastFunction;
};

const getToastType = (status?: ToastStatus) =>
  status === "success" || status === "error" || status === "warning" || status === "loading"
    ? status
    : "info";

const toast = ((options: ToastOptions) => {
  const { status, isClosable, ...rest } = options;

  return toaster.create({
    ...rest,
    type: getToastType(status),
    closable: isClosable,
  } as Parameters<typeof toaster.create>[0]);
}) as ToastFunction;

toast.close = (id?: string) => {
  toaster.dismiss(id);
};

toast.closeAll = () => {
  toaster.dismiss();
};

toast.update = (id: string, options: ToastOptions) => {
  const { status, isClosable, ...rest } = options;

  return toaster.update(id, {
    ...rest,
    type: getToastType(status),
    closable: isClosable,
  } as Parameters<typeof toaster.update>[1]);
};

toast.isActive = (id: string) => toaster.isVisible(id);

toast.show = toast;

export type Toast = ToastFunction;

export const useToast = () => toast;
