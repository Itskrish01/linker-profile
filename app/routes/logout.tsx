import { LoaderFunction, redirectDocument } from "@remix-run/node";
import { destroySession, getSession } from "~/utils/auth.server";

export const action: LoaderFunction = async ({ request }) => {
  const session = await getSession(request.headers.get("cookie"));

  return redirectDocument("/login", {
    headers: { "set-cookie": await destroySession(session) },
  });
};
