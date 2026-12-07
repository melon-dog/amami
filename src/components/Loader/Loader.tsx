import { Spinner } from "@amami/components";

export const Loader = () => (
  <div className="
    absolute inset-s-0 inset-bs-0 z-9999 flex items-center justify-center
    bg-black/20 backdrop-blur-[10px] block-screen inline-full
  ">
    <Spinner />
  </div>
);
