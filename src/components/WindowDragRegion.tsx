// The height lives in `--title-bar-height` (src/index.css); keep it in sync with
// TITLE_BAR_HEIGHT in public/electron.js.
export const WindowDragRegion = () => (
  <div
    aria-hidden="true"
    className="
      fixed inset-x-0 inset-bs-0 z-50 [-webkit-app-region:drag]
      block-(--title-bar-height)
    "
  />
);
