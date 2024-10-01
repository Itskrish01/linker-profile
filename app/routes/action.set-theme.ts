import { createThemeAction } from "remix-themes";
import { themeSessionResolver } from "~/utils/auth.server";

export const action = createThemeAction(themeSessionResolver);
