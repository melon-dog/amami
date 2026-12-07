import { type ComponentProps } from "react";

import { Fragment } from "react/jsx-runtime";

export const NoticeSteps = ({ steps, ...props }: { steps: string[] } & ComponentProps<"div">) => (
  <div {...props} className="flex">
    {steps.map((step, index) => (
      <Fragment key={step}>
        <div className="
          flex items-center justify-center gap-2.5 rounded-lg border
          border-gray-500 px-3.75 py-2.5 text-gray-400
        ">
          <h2 className="
            rounded-[100%] bg-gray-500 p-1 text-center text-sm font-semibold
            block-6.5 inline-6.5
          ">
            {index + 1}
          </h2>
          <h2 className="text-sm font-semibold uppercase">{step}</h2>
        </div>
        {index < steps.length - 1 && (
          <div className="flex grow items-center justify-center">
            <div className="border border-gray-500 block-px inline-7.5" />
          </div>
        )}
      </Fragment>
    ))}
  </div>
);
