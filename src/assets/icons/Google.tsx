import { IconBase } from "./IconBase";
import { type IconProps } from "./types";

export const GoogleIcon = (props: IconProps) => (
  <IconBase data-testid="google-icon" viewBox="0 0 24 24" {...props}>
    <path
      className="fill-[#4285F4]"
      d="M23.52 12.27C23.52 11.42 23.44 10.6 23.3 9.82H12V14.46H18.46C18.18 15.96 17.33 17.23 16.06 18.08V21.09H19.94C22.21 19 23.52 15.93 23.52 12.27Z"
    />
    <path
      className="fill-[#34A853]"
      d="M12 24C15.24 24 17.96 22.93 19.94 21.09L16.06 18.08C14.99 18.8 13.62 19.23 12 19.23C8.88 19.23 6.23 17.12 5.29 14.28H1.28V17.39C3.25 21.31 7.31 24 12 24Z"
    />
    <path
      className="fill-[#FBBC05]"
      d="M5.29 14.28C5.05 13.56 4.91 12.79 4.91 12C4.91 11.21 5.05 10.44 5.29 9.72V6.61H1.28C0.46 8.23 0 10.06 0 12C0 13.94 0.46 15.77 1.28 17.39L5.29 14.28Z"
    />
    <path
      className="fill-[#EA4335]"
      d="M12 4.77C13.76 4.77 15.34 5.38 16.59 6.57L20.03 3.13C17.95 1.19 15.24 0 12 0C7.31 0 3.25 2.69 1.28 6.61L5.29 9.72C6.23 6.88 8.88 4.77 12 4.77Z"
    />
  </IconBase>
);
