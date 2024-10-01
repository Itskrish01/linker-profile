import { json, LoaderFunction, MetaFunction, redirect } from "@remix-run/node";
import { Link, useLoaderData } from "@remix-run/react";
import { prisma } from "~/utils/prisma.server";
import { ProfileCard } from "~/components/profile-card";

export const loader: LoaderFunction = async ({ params }) => {
  const username = params.username;
  if (!username) {
    return redirect("/");
  }
  const userProfile = await prisma.user.findUnique({
    where: { username: username },
    include: {
      profile: true,
      links: true,
    },
  });

  if (!userProfile) {
    return redirect("/");
  }

  return json({ userProfile });
};

export default function ProfilePage() {
  const { userProfile } = useLoaderData<typeof loader>();
  return (
    <div className=" min-h-screen sm:mt-32">
      <Link
        to="/"
        className="absolute sm:top-4 bottom-4 left-4 underline underline-offset-4 text-dark dark:text-white hover:text-gray-700 "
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
