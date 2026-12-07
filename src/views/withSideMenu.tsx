import { type ReactElement } from "react";

import { AppLayout } from "./AppLayout";

export const withSideMenu = (body: ReactElement) => <AppLayout>{body}</AppLayout>;
