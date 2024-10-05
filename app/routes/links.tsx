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
  useFetcher,
} from "@remix-run/react";
import { useState, useEffect, useRef, useCallback } from "react";
import toast from "react-hot-toast";
import { DashboardLayout } from "~/components/dashboard-layout";
import LinkCard from "~/components/link-card";
import { Button } from "~/components/ui/button";
import { requireUserId } from "~/utils/auth.server";
import { prisma } from "~/utils/prisma.server";
import { Loader2, Plus } from "lucide-react";
import { Link } from "@prisma/client";
import { providers } from "~/lib/constants";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Label } from "~/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";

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

export default function Index() {
  const { links } = useLoaderData<LoaderData>();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newLink, setNewLink] = useState({
    id: "",
    provider: providers[0].value,
    url: "",
  });
  const fetcher = useFetcher<ActionData>();

  useEffect(() => {
    if (fetcher.data?.success) {
      toast.success(fetcher.data.message || "Link updated successfully");
      setIsModalOpen(false);
    } else if (fetcher.data?.error) {
      toast.error(fetcher.data.error);
    }
  }, [fetcher.data]);

  const addLink = () => {
    fetcher.submit(
      { action: "add", ...newLink },
      { method: "POST", action: "/api/links" }
    );
  };

  const removeLink = (id: string) => {
    fetcher.submit(
      { action: "remove", id },
      { method: "POST", action: "/api/links" }
    );
  };

  const updateLink = useCallback(
    (id: string, updates: Partial<Link>) => {
      const formData = new FormData();
      formData.append("action", "update");
      formData.append("id", id);
      if (updates.provider) formData.append("provider", updates.provider);
      if (updates.url) formData.append("url", updates.url);

      fetcher.submit(formData, { method: "POST", action: "/api/links" });
    },
    [fetcher]
  );

  const isSubmitting = fetcher.state === "submitting";

  return (
    <DashboardLayout>
      <div className="bg-lightPrimary dark:bg-darkSecondary rounded-xl p-4 md:p-6 lg:p-10 col-span-1 lg:col-span-3 shadow-lg">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl lg:text-4xl font-bold text-dark dark:text-lightPrimary">
            Customize your Links
          </h2>
        </div>
        <p className="text-dark dark:text-lightPrimary text-sm lg:text-base mb-8">
          Add, edit, or remove links to share all your profiles with the world
        </p>

        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="w-full mb-3 rounded-xl">
              <Plus className="mr-2 h-4 w-4" />
              Add new link
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle className="dark:text-light text-dark">
                Add New Link
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-1">
                <Label htmlFor="platform" className="text-right">
                  Platform
                </Label>
                <Select
                  value={newLink.provider}
                  onValueChange={(value) =>
                    setNewLink({ ...newLink, provider: value })
                  }
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select a platform" />
                  </SelectTrigger>
                  <SelectContent>
                    {providers.map((provider) => (
                      <SelectItem
                        key={provider.value}
                        value={provider.value}
                        className="text-dark dark:text-light"
                      >
                        <div className="flex items-center text-dark dark:text-light">
                          {provider.icon}
                          <span className="ml-2">{provider.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="url" className="text-right">
                  URL
                </Label>
                <Input
                  id="url"
                  value={newLink.url}
                  onChange={(e) =>
                    setNewLink({ ...newLink, url: e.target.value })
                  }
                  className="col-span-3"
                  placeholder="https://example.com"
                />
              </div>
            </div>
            <Button
              type="submit"
              className="bg-gradient-to-r from-lightSecondary to-light dark:from-dark/60 dark:to-darkSecondary/50 text-dark dark:text-white mt-1 w-full py-3 text-lg font-semibold rounded-xl transition-all duration-300 ease-in-out transform"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Profile"
              )}
            </Button>
          </DialogContent>
        </Dialog>

        <div className="space-y-4">
          {links.map((link, index) => (
            <EnhancedLinkCard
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
      </div>
    </DashboardLayout>
  );
}

interface Platform {
  value: string;
  label: string;
  icon: React.ReactNode;
}

function EnhancedLinkCard({
  linkNumber,
  selectedPlatform,
  linkValue,
  platforms,
  onRemove,
  onPlatformChange,
  onLinkChange,
}: {
  linkNumber: number;
  selectedPlatform: string;
  linkValue: string;
  platforms: Platform[];
  onRemove: () => void;
  onPlatformChange: (platform: string) => void;
  onLinkChange: (link: string) => void;
}) {
  const [localLinkValue, setLocalLinkValue] = useState(linkValue);
  const [localPlatform, setLocalPlatform] = useState(selectedPlatform);
  const updateTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setLocalLinkValue(linkValue);
    setLocalPlatform(selectedPlatform);
  }, [linkValue, selectedPlatform]);

  const handleLinkChange = (newValue: string) => {
    setLocalLinkValue(newValue);

    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }

    updateTimeoutRef.current = setTimeout(() => {
      onLinkChange(newValue);
    }, 100);
  };

  const handlePlatformChange = (value: string) => {
    setLocalPlatform(value);
    onPlatformChange(value);
  };

  useEffect(() => {
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, []);

  return (
    <LinkCard
      linkNumber={linkNumber}
      selectedPlatform={localPlatform}
      linkValue={localLinkValue}
      platforms={platforms}
      onRemove={onRemove}
      onPlatformChange={handlePlatformChange}
      onLinkChange={handleLinkChange}
    />
  );
}
