import { type ReactElement, useEffect, useRef, useState } from "react";

type Props = {
  children: ReactElement[];
};

export const Slider = ({ children }: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const count = children.length;

  const goTo = (index: number) => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    container.scrollTo({ behavior: "smooth", left: index * container.clientWidth });
    setActive(index);
  };

  useEffect(() => {
    if (count < 2) {
      return;
    }

    const timer = setTimeout(() => {
      goTo((active + 1) % count);
    }, 5000);

    return () => clearTimeout(timer);
  }, [active, count]);

  return (
    <div
      className="relative overflow-hidden rounded-e-[30px] bg-surface-raised"
      style={{
        backgroundImage:
          "linear-gradient(180deg, transparent 36.43%, color-mix(in srgb, var(--color-gray-900) 50%, transparent) 53.65%, var(--color-gray-900) 76.24%)",
      }}
    >
      <div
        onScroll={event => {
          const container = event.currentTarget;
          const index = Math.round(container.scrollLeft / container.clientWidth);

          if (index !== active) {
            setActive(index);
          }
        }}
        ref={containerRef}
        className="
          flex snap-x snap-mandatory scrollbar-none overflow-x-auto
          scroll-smooth block-182.5
          [&::-webkit-scrollbar]:hidden
        "
      >
        {children.map((child, index) => (
          <div key={index} className="
            shrink-0 snap-start block-full inline-full
          ">
            {child}
          </div>
        ))}
      </div>

      <div className="
        absolute inset-s-1/2 inset-be-15 flex -translate-x-1/2 gap-2
      ">
        {Array.from({ length: count }).map((_, index) => (
          <button
            aria-label={`Go to slide ${index + 1}`}

            key={index}
            onClick={() => goTo(index)}
            type="button"
            className={`
              rounded-full transition-all block-2.5
              ${index === active ? `bg-green inline-6` : `
                bg-text-muted inline-2.5
              `}
            `}
          />
        ))}
      </div>
    </div>
  );
};
