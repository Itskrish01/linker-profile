import {
  ActionFunction,
  LoaderFunction,
  MetaFunction,
  json,
  redirect,
} from "@remix-run/node";
import {
  useActionData,
  useLoaderData,
  Form,
  useNavigation,
} from "@remix-run/react";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { DashboardLayout } from "~/components/dashboard-layout";
import LinkCard from "~/components/link-card";
import { Button } from "~/components/ui/button";
import { requireUserId } from "~/utils/auth.server";
import { prisma } from "~/utils/prisma.server";
import { Plus } from "lucide-react";
import { Link } from "@prisma/client";
import { providers } from "~/lib/constants";

interface UserProfile {
  firstName: string;
  lastName: string;
  mockEmail: string;
  imageUrl: string;
}

interface LoaderData {
  userProfile: UserProfile;
  links: Link[];
}

interface ActionData {
  error?: string;
  success?: boolean;
  message?: string;
}

export const meta: MetaFunction = () => {
  return [
    { title: "Links - Linker" },
    { name: "description", content: "Add Links to your card" },
  ];
};

export const loader: LoaderFunction = async ({
  request,
}): Promise<Response> => {
  const userId = await requireUserId(request);
  if (userId === null) return redirect("/login");

  const userData = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      profile: {
        select: {
          firstName: true,
          lastName: true,
          mockEmail: true,
          imageUrl: true,
        },
      },
      links: {
        select: {
          id: true,
          provider: true,
          url: true,
        },
      },
    },
  });

  if (!userData) {
    throw new Error("User not found");
  }

  return json({
    userProfile: userData.profile,
    links: userData.links,
  });
};

export const action: ActionFunction = async ({
  request,
}): Promise<Response> => {
  const userId = await requireUserId(request);
  const formData = await request.formData();

  const linksData = JSON.parse(formData.get("links") as string);

  if (!Array.isArray(linksData)) {
    return json<ActionData>({ error: "Invalid links data" }, { status: 400 });
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        links: linksData.map((link: Link) => ({
          provider: link.provider,
          url: link.url,
        })),
      },
    });

    return json<ActionData>({
      message: "Links updated successfully",
      success: true,
    });
  } catch (error) {
    console.error("Error updating links:", error);
    return json<ActionData>(
      { error: "Failed to update links", success: false },
      { status: 500 }
    );
  }
};

export default function Index() {
  const { links: initialLinks } = useLoaderData<typeof loader>();
  const actionData = useActionData();
  const navigation = useNavigation();
  const [links, setLinks] = useState(initialLinks);
  const isSubmitting = navigation.state === "submitting";
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    if (actionData?.success) {
      toast.success("Links updated successfully");
    } else if (actionData?.error) {
      toast.error("Failed to update links");
    }
  }, [actionData]);

  const addLink = () => {
    if (links.length <= 5) {
      setLinks([
        ...links,
        { id: crypto.randomUUID(), provider: providers[0].value, url: "" },
      ]);
    }
  };

  const removeLink = (id) => {
    setLinks(links.filter((link) => link.id !== id));
  };

  const updateLink = (id, updates) => {
    setLinks(
      links.map((link) => (link.id === id ? { ...link, ...updates } : link))
    );
  };

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    document.documentElement.classList.toggle("dark");
  };

  return (
    <DashboardLayout>
      <div className="bg-lightPrimary dark:bg-darkSecondary rounded-xl p-4 md:p-6 lg:p-10 col-span-1 lg:col-span-3 shadow-lg">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl lg:text-4xl font-bold text-dark dark:text-lightPrimary">
            Customize your Links
          </h2>
        </div>
        <p className="text-dark dark:text-lightPrimary text-sm lg:text-base mb-8">
          Add/edit/remove links below and then share all your profiles with the
          world
        </p>
        <Form method="POST">
          <input type="hidden" name="links" value={JSON.stringify(links)} />
          <Button
            type="button"
            variant="outline"
            className="w-full mb-3 rounded-xl"
            onClick={addLink}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add new link
          </Button>
          <div className="space-y-4">
            {links.map((link, index) => (
              <LinkCard
                key={link.id}
                linkNumber={index + 1}
                selectedPlatform={link.provider}
                linkValue={link.url}
                platforms={providers}
                onRemove={() => removeLink(link.id)}
                onPlatformChange={(platform) =>
                  updateLink(link.id, { provider: platform })
                }
                onLinkChange={(url) => updateLink(link.id, { url })}
              />
            ))}
          </div>
          <Button
            type="submit"
            className="bg-gradient-to-r from-lightSecondary to-light dark:from-darkPrimary dark:to-dark  text-dark dark:text-white  mt-8 w-full py-3 text-lg font-semibold rounded-xl transition-all duration-300 ease-in-out transform"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save Profile"}
          </Button>
        </Form>
      </div>
    </DashboardLayout>
  );
}
