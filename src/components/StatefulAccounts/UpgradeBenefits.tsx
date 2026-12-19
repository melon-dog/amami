import { Fragment, type ReactNode } from "react";

import {
  ArrowDownIcon,
  KeyIcon,
  QuantumIcon,
  SlidersIcon,
} from "../../assets/icons";

const BENEFITS: Array<{
  id: string;
  title: string;
  description: string;
  icon: ReactNode;
}> = [
  {
    id: "address",
    title: "Keep your address",
    description: "Your address stays the same, so nothing needs to be migrated.",
    icon: (
      <KeyIcon
        className="text-green-light block-4 inline-4"
        stroke="currentColor"
      />
    ),
  },
  {
    id: "signing-keys",
    title: "Configure your signing keys",
    description: "Add, switch or rotate signing keys whenever you want.",
    icon: (
      <SlidersIcon
        className="text-green-light block-4 inline-4"
        stroke="currentColor"
      />
    ),
  },
  {
    id: "recovery",
    title: "Post-quantum recovery",
    description:
      "A recovery key helps protect your funds if the current signing method becomes unsafe.",
    icon: <QuantumIcon className="text-green-light block-4 inline-4" />,
  },
];

export const UpgradeBenefits = () => (
  <>
    <div
      className="mbs-4 flex items-stretch gap-2"
      data-testid="upgrade-benefits"
    >
      {BENEFITS.map((benefit, index) => (
        <Fragment key={benefit.id}>
          <div
            className="
              flex flex-1 flex-col rounded-md border border-green/30 bg-green/5
              p-3 min-inline-0
            "
            data-testid={`upgrade-benefit-${benefit.id}`}
          >
            <div className="flex items-center gap-2">
              <span className="
                flex shrink-0 items-center justify-center rounded-md bg-green/10
                text-green-light block-7 inline-7
              ">
                {benefit.icon}
              </span>
              <h3 className="m-0 text-xs font-semibold text-gray-100">
                {benefit.title}
              </h3>
            </div>
            <p className="mbs-2 mbe-0 text-xs text-gray-400">
              {benefit.description}
            </p>
          </div>
          {index < BENEFITS.length - 1 && (
            <span
              aria-hidden="true"
              className="flex shrink-0 items-center"
              data-testid="upgrade-benefit-arrow"
            >
              <ArrowDownIcon className="
                -rotate-90 text-green-light block-4 inline-4
              " />
            </span>
          )}
        </Fragment>
      ))}
    </div>
    <p className="mbs-3 text-xs text-gray-400">
      The recovery key is not a wallet backup. It cannot restore a forgotten
      password, seed phrase or secret key.
    </p>
  </>
);
