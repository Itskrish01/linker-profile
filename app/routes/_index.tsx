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

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { DashboardLayout } from "~/components/dashboard-layout";
import { Avatar, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { requireUserId } from "~/utils/auth.server";
import { prisma } from "~/utils/prisma.server";
import { UploadButton } from "~/utils/uploadthing";

export const loader: LoaderFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  if (userId === null) return redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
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
  const firstName = String(formData.get("firstName") ?? "");
  const lastName = String(formData.get("lastName") ?? "");
  const email = String(formData.get("email") ?? "");
  const bio = String(formData.get("bio") ?? "");
  const location = String(formData.get("location") ?? "");
  const website = String(formData.get("website") ?? "");
  const education = String(formData.get("education") ?? "");
  const pronouns = String(formData.get("pronouns") ?? "");
  const work = String(formData.get("work") ?? "");

  if (!firstName || !lastName || !email) {
    return json(
      { error: "First name, last name, and email are required" },
      { status: 400 }
    );
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        profile: {
          set: {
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

  const [firstName, setFirstName] = useState(user.profile?.firstName ?? "");
  const [lastName, setLastName] = useState(user.profile?.lastName ?? "");
  const [email, setEmail] = useState(user.profile?.mockEmail ?? "");
  const [bio, setBio] = useState(user.profile?.bio ?? "");
  const [location, setLocation] = useState(user.profile?.location ?? "");
  const [website, setWebsite] = useState(user.profile?.website ?? "");
  const [education, setEducation] = useState(user.profile?.education ?? "");
  const [pronouns, setPronouns] = useState(user.profile?.pronouns ?? "");
  const [work, setWork] = useState(user.profile?.work ?? "");

  const isSubmitting = transition.state === "submitting";

  const handleUploadComplete = async (res) => {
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
      <div className="gap-6 lg:grid-cols-5 bg-gradient-to-br from-indigo-100 to-purple-100 md:p-6 rounded-2xl">
        <Form
          method="POST"
          className="bg-white rounded-xl p-4 md:p-6 lg:p-10 col-span-1 lg:col-span-3 shadow-lg"
        >
          <h2 className="text-3xl lg:text-4xl font-bold mb-4 text-indigo-800">
            Profile Details
          </h2>
          <p className="text-sm lg:text-base mb-8">
            Personalize your profile to make it uniquely yours.
          </p>

          <div className="flex flex-col items-center space-y-4 p-6 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl">
            <h3 className="text-lg font-semibold text-indigo-700 mb-2">
              Profile Picture
            </h3>

            <div className="relative group">
              <Avatar className="w-32 h-32 border-4 border-white shadow-lg">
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
                  "bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white",
                allowedContent: "text-xs text-purple-600",
              }}
            />

            <p className="text-purple-600 text-xs text-center max-w-xs">
              Image must be below 1024x1024 and less than 1MB. Use PNG or JPG
              format.
            </p>
          </div>

          <div className="space-y-6 mt-3">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="firstName"
                className="text-indigo-700 font-semibold"
              >
                First Name
              </label>
              <Input
                id="firstName"
                type="text"
                name="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Your first name"
                className="w-full border-indigo-200 focus:border-purple-400 focus:ring-purple-400"
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <label
                htmlFor="lastName"
                className="text-indigo-700 font-semibold"
              >
                Last Name
              </label>
              <Input
                id="lastName"
                type="text"
                name="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Your last name"
                className="w-full border-indigo-200 focus:border-purple-400 focus:ring-purple-400"
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-indigo-700 font-semibold">
                Email
              </label>
              <Input
                id="email"
                type="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                className="w-full border-indigo-200 focus:border-purple-400 focus:ring-purple-400"
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="bio" className="text-indigo-700 font-semibold">
                Bio
              </label>
              <Textarea
                id="bio"
                name="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us about yourself..."
                className="w-full border-indigo-200 focus:border-purple-400 focus:ring-purple-400"
                rows={4}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label
                htmlFor="location"
                className="text-indigo-700 font-semibold"
              >
                Location
              </label>
              <Input
                id="location"
                type="text"
                name="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Your location"
                className="w-full border-indigo-200 focus:border-purple-400 focus:ring-purple-400"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label
                htmlFor="website"
                className="text-indigo-700 font-semibold"
              >
                Website
              </label>
              <Input
                id="website"
                type="url"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://yourwebsite.com"
                className="w-full border-indigo-200 focus:border-purple-400 focus:ring-purple-400"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label
                htmlFor="education"
                className="text-indigo-700 font-semibold"
              >
                Education
              </label>
              <Input
                id="education"
                type="text"
                name="education"
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                placeholder="Your educational background"
                className="w-full border-indigo-200 focus:border-purple-400 focus:ring-purple-400"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label
                htmlFor="pronouns"
                className="text-indigo-700 font-semibold"
              >
                Pronouns
              </label>
              <Input
                id="pronouns"
                type="text"
                name="pronouns"
                value={pronouns}
                onChange={(e) => setPronouns(e.target.value)}
                placeholder="Your pronouns"
                className="w-full border-indigo-200 focus:border-purple-400 focus:ring-purple-400"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="work" className="text-indigo-700 font-semibold">
                Work
              </label>
              <Input
                id="work"
                type="text"
                name="work"
                value={work}
                onChange={(e) => setWork(e.target.value)}
                placeholder="Your current work or position"
                className="w-full border-indigo-200 focus:border-purple-400 focus:ring-purple-400"
              />
            </div>
          </div>
          <Button
            type="submit"
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white mt-8 w-full py-3 text-lg font-semibold rounded-xl transition-all duration-300 ease-in-out transform hover:scale-105"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save Profile"}
          </Button>
        </Form>
      </div>
    </DashboardLayout>
  );
}
