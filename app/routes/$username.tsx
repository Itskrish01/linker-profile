import { json, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { Link, isRouteErrorResponse, useLoaderData, useParams, useRouteError } from "@remix-run/react";
import { useCallback, useEffect, useState } from "react";
import { ProfileView } from "~/components/profile-card";
import { SITE_URL } from "~/lib/firebase";
import { getPublicProfile } from "~/lib/profile.server";
import type { Block } from "~/lib/types";

export async function loader({ params }: LoaderFunctionArgs) {
  const data = await getPublicProfile(params.username ?? "");
  if (!data) throw new Response("Not found", { status: 404 });
  return json(data, {
    headers: { "Cache-Control": "public, max-age=10, s-maxage=30, stale-while-revalidate=300" },
  });
}

export const meta: MetaFunction<typeof loader> = ({ data, params }) => {
  if (!data) return [{ title: `@${params.username} — not found · Linker` }];
  const { profile } = data;
  const title = profile.seo.title || `${profile.displayName} (@${profile.username}) · Linker`;
  const description =
    profile.seo.description || profile.bio || `All of ${profile.displayName}'s links, in one place.`;
  const url = `${SITE_URL}/${profile.username}`;
  const image = profile.avatarUrl.startsWith("http")
    ? profile.avatarUrl
    : "https://utfs.io/f/UYkMrjQluS0T2LITcvlPTmSCBnfX80wUWo1DGEc9JvdkLHs5";
  return [
    { title },
    { name: "description", content: description },
    { property: "og:type", content: "profile" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: image },
    { name: "twitter:card", content: "summary" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    { name: "theme-color", content: profile.design.background.color },
    { tagName: "link", rel: "canonical", href: url },
  ];
};

export default function PublicProfile() {
  const { profile, stats } = useLoaderData<typeof loader>();
  const [views, setViews] = useState(stats.views);

  useEffect(() => {
    let alive = true;
    import("~/lib/profile-service.client").then(async ({ recordView }) => {
      const key = `lp:viewed:${profile.uid}`;
      let already = false;
      try {
        already = Boolean(sessionStorage.getItem(key));
      } catch {
        /* ignore */
      }
      await recordView(profile.uid);
      if (alive && !already) setViews((v) => v + 1);
    });
    import("~/lib/firebase.client").then(({ track }) =>
      track("profile_view", { username: profile.username, layout: profile.design.layout })
    );
    return () => {
      alive = false;
    };
  }, [profile.uid, profile.username, profile.design.layout]);

  const onBlockClick = useCallback(
    (block: Block) => {
      import("~/lib/profile-service.client").then(({ recordClick }) =>
        recordClick(profile.uid, block.id, block.title || block.url)
      );
    },
    [profile.uid]
  );

  return <ProfileView profile={profile} views={views} onBlockClick={onBlockClick} />;
}

export function ErrorBoundary() {
  const error = useRouteError();
  const { username = "" } = useParams();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="grid min-h-screen place-items-center bg-paper px-6">
      <div className="max-w-md text-center">
        <p className="tag">{missing ? "Unclaimed" : "Error"}</p>
        <h1 className="font-display mt-3 text-heading">
          {missing ? (
            <>
              This link is <em>still free</em>.
            </>
          ) : (
            <>
              We couldn&apos;t load <em>this card</em>.
            </>
          )}
        </h1>
        <p className="mt-4 text-slate">
          {missing
            ? "Nobody has claimed this username yet. It could be yours in about thirty seconds."
            : "Something went wrong fetching this profile. Try refreshing."}
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to={`/signup?username=${encodeURIComponent(username)}`} className="pill-filled">
            Claim it
          </Link>
          <Link to="/" className="pill-ghost">
            What is Linker?
          </Link>
        </div>
      </div>
    </main>
  );
}
