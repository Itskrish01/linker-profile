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
import MobileMock from "~/components/mobile-mock";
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

  return json<LoaderData>({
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
  const { userProfile, links: initialLinks } = useLoaderData<LoaderData>();
  const actionData = useActionData<ActionData>();
  const navigation = useNavigation();
  const [links, setLinks] = useState<Link[]>(initialLinks);
  const isSubmitting = navigation.state === "submitting";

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

  const removeLink = (id: string) => {
    setLinks(links.filter((link) => link.id !== id));
  };

  const updateLink = (id: string, updates: Partial<Link>) => {
    setLinks(
      links.map((link) => (link.id === id ? { ...link, ...updates } : link))
    );
  };

  return (
    <DashboardLayout>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5 bg-gradient-to-br from-indigo-100 to-purple-100 md:p-6 rounded-2xl">
        <div className="hidden lg:flex rounded-xl p-4 lg:p-8 col-span-1 lg:col-span-2 items-center justify-center bg-white shadow-lg">
          <MobileMock
            firstName={userProfile.firstName}
            lastName={userProfile.lastName}
            email={userProfile.mockEmail}
            imageUrl={userProfile.imageUrl}
            links={links}
          />
        </div>
        <div className="bg-white rounded-xl p-4 md:p-6 lg:p-10 col-span-1 lg:col-span-3 shadow-lg">
          <h2 className="text-3xl lg:text-4xl font-bold mb-4 text-indigo-800">
            Customize your Links
          </h2>
          <p className="text-purple-600 text-sm lg:text-base mb-8">
            Add/edit/remove links below and then share all your profiles with
            the world
          </p>
          <Form method="POST">
            <input type="hidden" name="links" value={JSON.stringify(links)} />
            <Button
              type="button"
              variant="outline"
              className="border border-purple-600 flex items-center gap-2 mb-6 w-full text-purple-600 hover:bg-purple-50 hover:text-purple-700 font-semibold text-base rounded-xl transition-all duration-300 ease-in-out transform hover:scale-105"
              onClick={addLink}
            >
              <Plus className="mr-2 h-4 w-4 text-purple-600" />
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
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white mt-8 w-full py-3 text-lg font-semibold rounded-xl transition-all duration-300 ease-in-out transform hover:scale-105"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving..." : "Save Links"}
            </Button>
          </Form>
        </div>
      </div>
    </DashboardLayout>
  );
}
