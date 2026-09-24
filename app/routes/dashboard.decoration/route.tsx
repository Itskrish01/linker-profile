import { redirect } from "@remix-run/node";

// The old "Decoration" tab now lives at /dashboard/design.
export const loader = () => redirect("/dashboard/design", 301);
