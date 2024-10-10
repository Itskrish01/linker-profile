import {
  ActionFunction,
  json,
  LoaderFunction,
  MetaFunction,
  redirect,
} from "@remix-run/node";
import { Link, useFetcher, useLoaderData } from "@remix-run/react";
import { prisma } from "~/utils/prisma.server";
import { ProfileCard } from "~/components/profile-card";
import { useEffect } from "react";

export const loader: LoaderFunction = async ({ params }) => {
  const username = params.username;
  if (!username) {
    return redirect("/");
  }

  const userProfile = await prisma.user.findUnique({
    where: { username: username },
  });

  if (!userProfile) {
    return redirect("/");
  }

  return json({ userProfile });
};

export const action: ActionFunction = async ({ params }) => {
  const username = params.username;

  if (!username) {
    return json({ error: "User is required" }, { status: 400 });
  }

  try {
    const currentUser = await prisma.user.findUnique({
      where: { username },
      select: { views: true },
    });

    if (currentUser?.views === null) {
      await prisma.user.update({
        where: { username },
        data: { views: 1 },
      });
    } else {
      await prisma.user.update({
        where: { username },
        data: {
          views: {
            increment: 1,
          },
        },
      });
    }

    const updatedUser = await prisma.user.findUnique({
      where: { username },
      select: { views: true },
    });

    return json({ views: updatedUser?.views });
  } catch (error) {
    console.error("Error updating views:", error);
    return json({ error: "Failed to increment view count" }, { status: 500 });
  }
};

export default function ProfilePage() {
  const { userProfile } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();

  useEffect(() => {
    fetcher.submit(null, {
      method: "post",
    });
  }, []);

  return (
    <div className="min-h-screen sm:mt-32">
      <Link
        to="/"
        className="absolute sm:top-4 bottom-4 left-4 underline underline-offset-4 text-dark dark:text-white hover:text-gray-700"
      >
        Get yours?
      </Link>
      <div className="max-w-4xl sm:mx-auto sm:p-4">
        <ProfileCard userProfile={userProfile} />
      </div>
    </div>
  );
}

export const meta: MetaFunction = ({ params }) => {
  return [
    { title: params.username + " - Profile on Linker" || "Profile" },
    {
      name: "description",
      content: `Check out this cool card, created by ${params.username}, using Linker.`,
    },
    {
      name: "twitter:description",
      content: `Check out this cool card, created by ${params.username}, using Linker.`,
    },
    {
      property: "og:description",
      content: `Check out this cool card, created by ${params.username}, using Linker.`,
    },
    {
      property: "og:url",
      content: "https://linker-profile.vercel.app" + "/" + params.username,
    },
    {
      name: "twitter:url",
      content: "https://linker-profile.vercel.app" + "/" + params.username,
    },
    {
      name: "twitter:title",
      content: params.username + " - Profile on Linker" || "Profile",
    },
    { name: "twitter:card", content: "summary_large_image" },
    {
      name: "twitter:image",
      content:
        "https://utfs.io/f/UYkMrjQluS0TepU4pPnJMlWAPnCfSRXIwkbUyQ36NGsBEKpH",
    },
    { property: "og:url", content: "https://linker-profile.vercel.app/" },
    {
      property: "og:image",
      content:
        "https://utfs.io/f/UYkMrjQluS0TepU4pPnJMlWAPnCfSRXIwkbUyQ36NGsBEKpH",
    },
  ];
};
