import { type SVGProps } from "react";

export const CheckmarkIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    {...props}
    className="fill-none block-4.5 inline-4.5"
    stroke="currentcolor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth="1.4"
    viewBox="0 0 18 18"
  >
    <circle cx="9" cy="9" r="6.75" />
    <path d="M6.1 9.15L8.05 11.1L12.1 6.85" />
  </svg>
);
