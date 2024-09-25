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
import { Image } from "lucide-react";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { DashboardLayout } from "~/components/dashboard-layout";
import MobileMock from "~/components/mobile-mock";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { requireUserId } from "~/utils/auth.server";
import { prisma } from "~/utils/prisma.server";
import { UploadButton } from "~/utils/uploadthing";

export const loader: LoaderFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  if (userId === null) return redirect("/login");
  const userProfile = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: {
        select: {
          firstName: true,
          lastName: true,
          mockEmail: true,
          imageUrl: true,
        },
      },
    },
  });
  console.log(userProfile);

  return json({ userProfile });
};

export const meta: MetaFunction = () => {
  return [
    { title: "Profile Details - Remix App" },
    { name: "description", content: "Update your profile details." },
  ];
};

// Action function to handle form submission
export const action: LoaderFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  const formData = await request.formData();

  // Extract form fields
  const firstName = String(formData.get("firstName") as string);
  const lastName = String(formData.get("lastName") as string);
  const email = String(formData.get("email") as string);
  const imageUrl = String(formData.get("imageUrl") as string);

  // Validate data
  if (
    typeof firstName !== "string" ||
    typeof lastName !== "string" ||
    typeof email !== "string" ||
    typeof imageUrl !== "string"
  ) {
    return json({ error: "Invalid form submission" }, { status: 400 });
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        profile: {
          update: {
            firstName,
            lastName,
            mockEmail: email,
            imageUrl: imageUrl,
          },
        },
      },
    });
    return json({ message: "Profile updated successfully", success: true });
  } catch (error) {
    return json(
      { error: "Failed to update profile", success: false },
      { status: 500 }
    );
  }
};

export default function Index() {
  const { userProfile } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const transition = useNavigation();

  const [firstName, setFirstName] = useState(
    userProfile?.profile?.firstName || ""
  );
  const [lastName, setLastName] = useState(
    userProfile?.profile?.lastName || ""
  );
  const [email, setEmail] = useState(userProfile?.profile?.mockEmail || "");
  const [imageUrl, setImageUrl] = useState(
    userProfile?.profile?.imageUrl || ""
  );

  const isSubmitting = transition.state === "submitting";

  useEffect(() => {
    if (actionData?.success) {
      toast.success("Profile updated successfully");
    } else if (actionData?.error) {
      toast.error("Failed to update profile");
    }
  }, [actionData]);

  return (
    <DashboardLayout>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="bg-white hidden lg:flex rounded-xl p-4 lg:p-8 col-span-1 lg:col-span-2 items-center justify-center">
          <MobileMock
            firstName={firstName}
            lastName={lastName}
            email={email}
            imageUrl={imageUrl}
          />
        </div>
        <Form
          method="POST"
          className="bg-white rounded-xl p-4 lg:p-8 col-span-1 lg:col-span-3"
        >
          <h2 className="text-2xl lg:text-3xl font-bold mb-3 text-dark">
            Profile Details
          </h2>
          <p className="text-grey text-sm lg:text-base">
            Add your details to create a personal touch to your profile.
          </p>

          {/* Profile Picture Upload */}
          <div className="bg-[#FBFBFA] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-4 mt-6 rounded-2xl">
            <p className="text-grey whitespace-nowrap">Profile Picture</p>
            <div className="w-full lg:w-52 h-52 bg-purple-200 rounded-xl border-2 border-dashed cursor-pointer border-purple-600 flex flex-col items-center justify-center relative">
              <Image className="h-10 w-10 text-purple-700" />
              <div className="flex items-center justify-center">
                <UploadButton
                  endpoint="imageUploader"
                  appearance={{
                    button: {
                      backgroundColor: "transparent",
                      color: "purple",
                    },
                  }}
                  className="text-purple-700 !bg-transparent"
                  onClientUploadComplete={(res) => {
                    if (res && res.length > 0) {
                      setImageUrl(res[0].url);
                      toast.success("Image uploaded successfully");
                    } else {
                      toast.error("Image upload failed");
                    }
                  }}
                  onUploadError={() => {
                    toast.error("Failed to upload image");
                  }}
                />
              </div>
            </div>
            <p className="text-grey text-xs text-center lg:text-left">
              Image must be below 1024x1024px. Use PNG or JPG format.
            </p>
          </div>

          <div className="bg-[#FBFBFA] p-4 mt-6 rounded-2xl space-y-6">
            <div className="space-y-3">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2 lg:gap-4">
                <p className="text-grey whitespace-nowrap">First Name</p>
                <Input
                  type="text"
                  name="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First Name"
                  className="w-full lg:w-[500px]"
                />
              </div>
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2 lg:gap-4">
                <p className="text-grey whitespace-nowrap">Last Name</p>
                <Input
                  type="text"
                  name="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last Name"
                  className="w-full lg:w-[500px]"
                />
              </div>
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2 lg:gap-4">
                <p className="text-grey whitespace-nowrap">Email</p>
                <Input
                  type="email"
                  name="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full lg:w-[500px]"
                />
              </div>
            </div>
            <input type="hidden" name="imageUrl" value={imageUrl} />
          </div>
          <Button
            type="submit"
            className="bg-purple-600 hover:bg-purple-700 text-white mt-6 w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save Profile"}
          </Button>
        </Form>
      </div>
    </DashboardLayout>
  );
}
