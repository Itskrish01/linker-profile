import { json, LoaderFunction, redirect } from "@remix-run/node";
import { useLoaderData, useNavigate } from "@remix-run/react";
import { Button } from "~/components/ui/button";
import { requireUserId } from "~/utils/auth.server";
import { prisma } from "~/utils/prisma.server";
import { ChevronLeft, Share2 } from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { ProfileCard } from "~/components/profile-card";
import { ModeToggle } from "~/components/theme-toggle";

export const loader: LoaderFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  const userProfile = await prisma.user.findUnique({
    where: { id: userId },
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
  const navigate = useNavigate();

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto p-4">
        <div className="flex justify-between items-center mb-4">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Button variant="ghost" type="button" onClick={() => navigate(-1)}>
              <ChevronLeft className="mr-2 h-5 w-5" />
              Back to Editor
            </Button>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-center gap-x-2"
          >
            <ModeToggle />
            <Button
              onClick={() => {
                navigator.clipboard
                  .writeText(
                    "https://linker-profile.vercel.app/" + userProfile.username
                  )
                  .then(() => {
                    toast.success("Link copied to clipboard");
                  })
                  .catch((err) => {
                    toast.error("Failed to copy the link");
                  });
              }}
              variant="ghost"
              type="button"
              className="flex items-center gap-x-2"
            >
              Share
              <Share2 className="mr-2 h-4 w-4" />
            </Button>
          </motion.div>
        </div>

        <ProfileCard userProfile={userProfile} />
      </div>
    </div>
  );
}
