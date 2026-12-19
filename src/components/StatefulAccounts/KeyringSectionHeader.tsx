export const KeyringSectionHeader = ({
  id,
  title,
  description,
}: {
  id: string;
  title: string;
  description?: string;
}) => (
  <div className="flex flex-col gap-1">
    <div className="flex items-center gap-3">
      <h3
        className="
          m-0 text-[11px] font-semibold tracking-[0.08em] text-gray-450
          uppercase
        "
        id={id}
      >
        {title}
      </h3>
      <div aria-hidden="true" className="flex-1 bg-gray-800 block-px" />
    </div>
    {description && (
      <p className="m-0 text-xs text-gray-400">{description}</p>
    )}
  </div>
);
