type WindowWithOptionalElectronAPI = Omit<Window, "electronAPI"> & {
  electronAPI?: Window["electronAPI"];
};

export const getElectronAPI = () =>
  (window as unknown as WindowWithOptionalElectronAPI).electronAPI;
