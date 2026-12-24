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
          m-0 text-xs font-semibold tracking-[0.08em] text-text-subtle uppercase
        "
        id={id}
      >
        {title}
      </h3>
      <div aria-hidden="true" className="flex-1 bg-surface-raised block-px" />
    </div>
    {description && (
      <p className="m-0 text-xs text-text-muted">{description}</p>
    )}
  </div>
);
