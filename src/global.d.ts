export { };

declare global {
  interface Window {
    electronAPI: {
      clipboardWriteText: (text: string) => void;
      clipboardClear: () => void;
      onDeeplink: (callback: (url: string) => void) => void;
      onAppUpdateDownloaded: (callback: () => void) => void;
      installAppUpdateAndQuit: () => void;
      getBackupData: () => Promise<Record<string, string> | undefined>;
      socialSignIn: (provider: "google" | "x") => Promise<{
        provider: "google" | "x";
        userId: string;
        name?: string;
        username?: string;
        email?: string;
      }>;
    };
  }
}
