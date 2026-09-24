import { redirect } from "@remix-run/react";

// The old "Decoration" tab now lives at /dashboard/design.
export const clientLoader = () => redirect("/dashboard/design");
