import type { ClientLoaderFunctionArgs, MetaFunction } from "@remix-run/react";
import { Link, isRouteErrorResponse, useLoaderData, useParams, useRouteError } from "@remix-run/react";
import { useCallback, useEffect, useState } from "react";
import { LogoMark } from "~/components/logo";
import { ProfileView } from "~/components/profile-card";
import { SITE_URL } from "~/lib/firebase";
import type { Block } from "~/lib/types";

export async function clientLoader({ params }: ClientLoaderFunctionArgs) {
  const { getPublicProfile } = await import("~/lib/profile-service.client");
  const data = await getPublicProfile(params.username ?? "");
  if (!data) throw new Response("Not found", { status: 404 });
  return data;
}

export const meta: MetaFunction<typeof clientLoader> = ({ data, params }) => {
  if (!data) return [{ title: `@${params.username} · Linker Profile` }];
  const { profile } = data as Awaited<ReturnType<typeof clientLoader>>;
  const title = profile.seo.title || `${profile.displayName} (@${profile.username}) · Linker Profile`;
  const description = profile.seo.description || profile.bio || `All of ${profile.displayName}'s links, in one place.`;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: `${SITE_URL}/${profile.username}` },
    { name: "theme-color", content: profile.design.background.color },
  ];
};

export default function PublicProfile() {
  const { profile, views: initialViews } = useLoaderData<typeof clientLoader>();
  const [views, setViews] = useState(initialViews);

  useEffect(() => {
    setViews(initialViews);
  }, [initialViews]);

  useEffect(() => {
    let alive = true;
    import("~/lib/profile-service.client").then(async ({ recordView }) => {
      let already = false;
      try {
        already = Boolean(sessionStorage.getItem(`lp:viewed:${profile.uid}`));
      } catch {
        /* storage unavailable */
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
    <main className="grid min-h-[100dvh] place-items-center bg-paper px-6">
      <div className="max-w-md text-center">
        <LogoMark className="mx-auto h-8 w-8" />
        <p className="eyebrow mt-8">{missing ? "404 · unclaimed" : "error"}</p>
        <h1 className="display mt-3 text-[40px] leading-[1.05] sm:text-heading">
          {missing ? `/${username} is still free.` : "This card didn't load."}
        </h1>
        <p className="mt-4 text-body text-fog">
          {missing
            ? "Nobody has claimed this username yet. It could be yours in about thirty seconds."
            : "Something went wrong fetching this profile. Try refreshing the page."}
        </p>
        <div className="mt-8 flex justify-center gap-2">
          {missing ? (
            <Link to={`/signup?username=${encodeURIComponent(username)}`} className="btn-primary">
              Claim /{username}
            </Link>
          ) : (
            <button type="button" onClick={() => window.location.reload()} className="btn-primary">
              Try again
            </button>
          )}
          <Link to="/" className="btn-ghost">
            What is Linker Profile?
          </Link>
        </div>
      </div>
    </main>
  );
}
