// Keep the height in sync with TITLE_BAR_HEIGHT in public/electron.js.
export const WindowDragRegion = () => (
  <div
    aria-hidden="true"
    className="
      fixed inset-x-0 inset-bs-0 z-50 [-webkit-app-region:drag] block-7.5
    "
  />
);
