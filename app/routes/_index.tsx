import {
  type LoaderFunction,
  type MetaFunction,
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
import { Loader2 } from "lucide-react";

import { useEffect } from "react";
import toast from "react-hot-toast";
import { DashboardLayout } from "~/components/dashboard-layout";
import { Avatar, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { requireUserId } from "~/utils/auth.server";
import { prisma } from "~/utils/prisma.server";
import { UploadButton } from "~/utils/uploadthing";

export const loader: LoaderFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  if (userId === null) return redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      username: true,
      profile: true,
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  return json({ user });
};

export const meta: MetaFunction = () => {
  return [
    { title: "Profile Details - Linker" },
    { name: "description", content: "Update your profile details." },
  ];
};

export const action: LoaderFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  const formData = await request.formData();
  const username = String(formData.get("username") ?? "").toLowerCase();
  const firstName = String(formData.get("firstName") ?? "");
  const lastName = String(formData.get("lastName") ?? "");
  const email = String(formData.get("email") ?? "");
  const bio = String(formData.get("bio") ?? "");
  const location = String(formData.get("location") ?? "");
  const website = String(formData.get("website") ?? "");
  const education = String(formData.get("education") ?? "");
  const pronouns = String(formData.get("pronouns") ?? "");
  const work = String(formData.get("work") ?? "");

  if (!username || !firstName || !lastName || !email) {
    return json(
      { error: "Username, first name, last name, and email are required" },
      { status: 400 }
    );
  }

  const existingUser = await prisma.user.findFirst({
    where: {
      username: { equals: username, mode: "insensitive" },
      NOT: { id: userId },
    },
  });

  if (existingUser) {
    return json(
      { error: "Username already exists", field: "username" },
      { status: 400 }
    );
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        username,
        profile: {
          update: {
            firstName,
            lastName,
            mockEmail: email,
            bio,
            location,
            website,
            education,
            pronouns,
            work,
          },
        },
      },
    });
    return json({ message: "Profile updated successfully", success: true });
  } catch (error) {
    console.error("Profile update error:", error);
    return json(
      { error: "Failed to update profile", success: false },
      { status: 500 }
    );
  }
};

export default function Index() {
  const { user } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const transition = useNavigation();
  const fetcher = useFetcher();

  const isSubmitting = transition.state === "submitting";

  const handleUploadComplete = async (res: any) => {
    if (res && res.length > 0) {
      const file = res[0];
      const formData = new FormData();
      formData.append("imageUrl", file.url);

      fetcher.submit(formData, {
        method: "POST",
        action: "/api/v1/upload-image",
      });
    }
  };

  useEffect(() => {
    if (actionData?.success) {
      toast.success("Profile updated successfully");
    } else if (actionData?.error) {
      toast.error(actionData.error);
    }
  }, [actionData]);

  return (
    <DashboardLayout>
      <Form
        method="POST"
        className="bg-lightPrimary dark:bg-darkSecondary rounded-xl p-4 md:p-6 lg:p-10 shadow-lg"
      >
        <h2 className="text-3xl lg:text-4xl font-bold mb-4 text-dark dark:text-white">
          Profile Details
        </h2>
        <p className="text-sm lg:text-base mb-8 text-dark dark:text-light">
          Personalize your profile to make it uniquely yours.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="md:col-span-2 lg:col-span-3">
            <div className="flex flex-col items-center space-y-4 p-6 bg-gradient-to-r from-lightSecondary to-light dark:from-darkPrimary dark:to-dark rounded-2xl">
              <h3 className="text-lg font-semibold text-dark dark:text-white mb-2">
                Profile Picture
              </h3>

              <div className="relative group">
                <Avatar className="w-32 h-32 border-4 border-white dark:border-gray-700 shadow-lg">
                  {user.profile?.imageUrl && (
                    <AvatarImage
                      src={user.profile.imageUrl}
                      className="object-cover w-full h-full"
                      alt="Profile picture"
                    />
                  )}
                </Avatar>
              </div>

              <UploadButton
                endpoint="imageUploader"
                onClientUploadComplete={handleUploadComplete}
                onUploadError={(error) => {
                  if (error.message.includes("FileSize")) {
                    toast.error(
                      "Image size exceeds 1MB limit. Please choose a smaller file."
                    );
                  } else {
                    toast.error("Failed to upload image. Please try again.");
                  }
                }}
                appearance={{
                  button:
                    "bg-gradient-to-r from-dark to-darkPrimary text-white",
                  allowedContent: "text-xs text-dark dark:text-white",
                }}
              />

              <p className="text-dark dark:text-white text-xs text-center max-w-xs">
                Image must be below 1024x1024 and less than 1MB. Use PNG or JPG
                format.
              </p>
            </div>
          </div>

          <div className="space-y-1 md:col-span-2 lg:col-span-3">
            <Label htmlFor="username" className="text-base">
              Slug
            </Label>
            <div className="flex w-full">
              <div className="rounded-l-lg whitespace-nowrap bg-dark h-auto flex items-center px-3 font-medium text-lg text-white">
                linker-profile.vercel.app/
              </div>
              <Input
                id="username"
                type="text"
                name="username"
                className="rounded-l-none text-lg"
                defaultValue={user?.username || ""}
                placeholder="username-slug"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="firstName">First Name</Label>
            <Input
              id="firstName"
              type="text"
              name="firstName"
              defaultValue={user.profile?.firstName || ""}
              placeholder="Your first name"
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="lastName">Last Name</Label>
            <Input
              id="lastName"
              type="text"
              name="lastName"
              defaultValue={user.profile?.lastName || ""}
              placeholder="Your last name"
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              name="email"
              defaultValue={user.profile?.mockEmail || ""}
              placeholder="your.email@example.com"
              required
            />
          </div>

          <div className="space-y-1 md:col-span-2 lg:col-span-3">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              name="bio"
              defaultValue={user.profile?.bio || ""}
              placeholder="Tell us about yourself..."
              rows={4}
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              type="text"
              name="location"
              defaultValue={user.profile?.location || ""}
              placeholder="Your location"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="website">Website</Label>
            <Input
              id="website"
              type="url"
              name="website"
              defaultValue={user.profile?.website || ""}
              placeholder="https://yourwebsite.com"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="education">Education</Label>
            <Input
              id="education"
              type="text"
              name="education"
              defaultValue={user.profile?.education || ""}
              placeholder="Your educational background"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="pronouns">Pronouns</Label>
            <Input
              id="pronouns"
              type="text"
              name="pronouns"
              defaultValue={user.profile?.pronouns || ""}
              placeholder="Your pronouns"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="work">Work</Label>
            <Input
              id="work"
              type="text"
              name="work"
              defaultValue={user.profile?.work || ""}
              placeholder="Your current work or position"
            />
          </div>
        </div>

        <Button
          type="submit"
          className="bg-gradient-to-r from-lightSecondary to-light dark:from-dark/60 dark:to-darkSecondary/50 text-dark dark:text-white mt-8 w-full py-3 text-lg font-semibold rounded-xl transition-all duration-300 ease-in-out transform"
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
      </Form>
    </DashboardLayout>
  );
}
