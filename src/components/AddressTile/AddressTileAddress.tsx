import { useLayoutEffect, useRef, useState } from "react";

import { truncateMiddle } from "@amami/tezos";

export const AddressTileAddress = ({ address }: { address: string }) => {
  const containerRef = useRef<HTMLSpanElement>(null);
  const measurementRef = useRef<HTMLSpanElement>(null);
  const [displayAddress, setDisplayAddress] = useState(address);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const measurement = measurementRef.current;

    if (!container || !measurement) {
      return;
    }

    const updateDisplayAddress = () => {
      const availableWidth = container.clientWidth;

      if (availableWidth === 0) {
        setDisplayAddress(address);
        return;
      }

      const measure = (value: string) => {
        measurement.textContent = value;
        return measurement.scrollWidth;
      };

      if (measure(address) <= availableWidth) {
        setDisplayAddress(address);
        return;
      }

      let minimumLength = 7;
      let maximumLength = address.length - 1;
      let fittingLength = minimumLength;

      while (minimumLength <= maximumLength) {
        const candidateLength = Math.floor((minimumLength + maximumLength) / 2);

        if (measure(truncateMiddle(address, candidateLength)) <= availableWidth) {
          fittingLength = candidateLength;
          minimumLength = candidateLength + 1;
        } else {
          maximumLength = candidateLength - 1;
        }
      }

      setDisplayAddress(truncateMiddle(address, fittingLength));
    };

    updateDisplayAddress();

    const resizeObserver = new ResizeObserver(updateDisplayAddress);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, [address]);

  return (
    <span
      className="
        relative block flex-1 truncate font-mono text-xs text-gray-300
        min-inline-0
      "
      data-testid="address-tile-full-address"
      ref={containerRef}
      title={address}
    >
      <span data-testid="address-tile-visible-address">{displayAddress}</span>
      <span
        aria-hidden="true"
        className="
          pointer-events-none invisible absolute inset-bs-0 font-mono text-xs
          whitespace-nowrap inline-max
        "
        data-testid="address-tile-address-measurement"
        ref={measurementRef}
      />
    </span>
  );
};
