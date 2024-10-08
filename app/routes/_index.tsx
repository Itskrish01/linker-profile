import {
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { Features } from "~/components/home/Features";
import { Footer } from "~/components/home/Footer";
import { Hero } from "~/components/home/Hero";
import { getUser } from "~/utils/auth.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await getUser(request);
  return json({ user });
}

export default function Index() {
  const { user } = useLoaderData<typeof loader>();

  return (
    <>
      <main className="isolate">
        <Hero isAuthenticated={!!user} />
        <Features />
      </main>
      <Footer />
    </>
  );
}

export const meta: MetaFunction = () => {
  return [
    { title: "Linker profile - Home" },
    {
      name: "description",
      content:
        "Ready to create something amazing? Design a profile card that's uniquely you - showcase your personality, connect with friends, and let your creativity shine! ✨",
    },
    {
      name: "twitter:description",
      content: `Ready to create something amazing? Design a profile card that's uniquely you - showcase your personality, connect with friends, and let your creativity shine! ✨`,
    },
    {
      property: "og:description",
      content: `Ready to create something amazing? Design a profile card that's uniquely you - showcase your personality, connect with friends, and let your creativity shine! ✨`,
    },
    {
      property: "og:url",
      content: "https://linker-profile.vercel.app",
    },
    {
      name: "twitter:url",
      content: "https://linker-profile.vercel.app",
    },
    {
      name: "twitter:title",
      content: "Linker profile - Home",
    },
    { name: "twitter:card", content: "summary_large_image" },
    {
      name: "twitter:image",
      content:
        "https://utfs.io/f/UYkMrjQluS0T2LITcvlPTmSCBnfX80wUWo1DGEc9JvdkLHs5",
    },
    { property: "og:url", content: "https://linker-profile.vercel.app/" },
    {
      property: "og:image",
      content:
        "https://utfs.io/f/UYkMrjQluS0T2LITcvlPTmSCBnfX80wUWo1DGEc9JvdkLHs5",
    },
  ];
};
