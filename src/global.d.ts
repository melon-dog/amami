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
      getSocialProviders: () => Promise<("google" | "twitter")[]>;
      socialSignIn: (provider: "google" | "twitter") => Promise<{
        provider: "google" | "twitter";
        userId: string;
        name?: string;
        username?: string;
        email?: string;
      }>;
    };
  }
}
