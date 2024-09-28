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
} from "@remix-run/react";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { DashboardLayout } from "~/components/dashboard-layout";
import MobileMock from "~/components/mobile-mock";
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
  const imageUrl = String(formData.get("imageUrl") ?? "");
  const bio = String(formData.get("bio") ?? "");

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
            imageUrl,
            bio,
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

  const [firstName, setFirstName] = useState(user.profile?.firstName ?? "");
  const [lastName, setLastName] = useState(user.profile?.lastName ?? "");
  const [email, setEmail] = useState(user.profile?.mockEmail ?? "");
  const [imageUrl, setImageUrl] = useState(user.profile?.imageUrl ?? "");
  const [bio, setBio] = useState(user.profile?.bio ?? "");

  const isSubmitting = transition.state === "submitting";

  useEffect(() => {
    if (actionData?.success) {
      toast.success("Profile updated successfully");
    } else if (actionData?.error) {
      toast.error(actionData.error);
    }
  }, [actionData]);

  return (
    <DashboardLayout>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5 bg-gradient-to-br from-indigo-100 to-purple-100 md:p-6 rounded-2xl">
        <div className="hidden lg:flex rounded-xl p-4 lg:p-8 col-span-1 lg:col-span-2 items-center justify-center bg-white shadow-lg">
          <MobileMock
            firstName={firstName}
            lastName={lastName}
            email={email}
            imageUrl={imageUrl}
          />
        </div>
        <Form
          method="POST"
          className="bg-white rounded-xl p-4 md:p-6 lg:p-10 col-span-1 lg:col-span-3 shadow-lg"
        >
          <h2 className="text-3xl lg:text-4xl font-bold mb-4 text-indigo-800">
            Profile Details
          </h2>
          <p className="text-purple-600 text-sm lg:text-base mb-8">
            Personalize your profile to make it uniquely yours.
          </p>

          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-6 mb-8 rounded-2xl">
            <p className="text-indigo-700 font-semibold">Profile Picture</p>
            <UploadButton
              endpoint="imageUploader"
              onClientUploadComplete={async (res) => {
                if (res && res.length > 0) {
                  setImageUrl(res[0].url);
                  toast.success("Image uploaded successfully");
                }
              }}
              onUploadError={() => {
                toast.error("Failed to upload image");
              }}
            />
            <p className="text-purple-600 text-xs text-center lg:text-left">
              Image must be below 1024x1024px. Use PNG or JPG format.
            </p>
          </div>

          <div className="space-y-6">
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
          </div>
          <input type="hidden" name="imageUrl" value={imageUrl} />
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
