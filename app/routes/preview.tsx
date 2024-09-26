import { json, LoaderFunction, redirect } from "@remix-run/node";
import { useLoaderData, useNavigate } from "@remix-run/react";
import SocialLink from "~/components/social-link";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { requireUserId } from "~/utils/auth.server";
import { prisma } from "~/utils/prisma.server";
import { ChevronLeft, Share2, Hexagon, Mail } from "lucide-react";
import { motion, useAnimation } from "framer-motion";
import { useEffect } from "react";
import toast from "react-hot-toast";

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
  const controls = useAnimation();

  useEffect(() => {
    controls.start("visible");
  }, [controls]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        delayChildren: 0.3,
        staggerChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
    },
  };

  const handleShare = () => {
    const currentUrl = window.location.origin;
    const shareUrl = `${currentUrl}/${userProfile.username}`;

    navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        toast.success("Link copied to clipboard!");
      })
      .catch((err) => {
        console.error("Failed to copy: ", err);
        toast.error("Failed to copy link!");
      });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 relative overflow-hidden">
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        {[...Array(50)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-white text-opacity-10"
            initial={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              scale: 0,
            }}
            animate={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              scale: [0, 1, 0],
              rotate: [0, 180, 360],
            }}
            transition={{
              repeat: Infinity,
              duration: 15 + Math.random() * 30,
              ease: "linear",
            }}
          >
            <Hexagon size={Math.random() * 24 + 12} />
          </motion.div>
        ))}
      </motion.div>

      <div className="relative z-10 mx-auto container max-w-7xl px-4 pt-6">
        <motion.div
          className="flex justify-between items-center mb-8"
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Button
            variant="ghost"
            onClick={() => navigate("/links")}
            className="text-white hover:bg-white/20 transition-colors duration-200"
          >
            <ChevronLeft className="mr-2 h-5 w-5" />
            Back to Editor
          </Button>
          <Button
            className="bg-white text-purple-900 hover:bg-purple-100 transition-colors duration-200"
            onClick={handleShare}
          >
            <Share2 className="mr-2 h-5 w-5" />
            Share Profile
          </Button>
        </motion.div>
      </div>

      <main className="relative z-10 w-full max-w-lg mx-auto mt-40">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate={controls}
          className="w-full"
        >
          <Card className="bg-white/10 backdrop-blur-md rounded-3xl shadow-2xl overflow-hidden border border-white/20">
            <CardContent className="p-8">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                <motion.div
                  className="w-32 h-32 rounded-full overflow-hidden border-4 border-white/50 shadow-lg flex-shrink-0"
                  whileHover={{ scale: 1.05, rotate: 5 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <img
                    src={userProfile?.profile?.imageUrl || "./placeholder.jpg"}
                    alt={userProfile?.profile?.firstName || "Profile"}
                    className="w-full h-full object-cover"
                  />
                </motion.div>
                <div className="flex flex-col items-center md:items-start">
                  <motion.h1
                    variants={itemVariants}
                    className="text-3xl font-bold text-center md:text-left text-white mb-2"
                  >
                    {userProfile?.profile?.firstName}{" "}
                    {userProfile?.profile?.lastName}
                  </motion.h1>
                  <motion.div
                    variants={itemVariants}
                    className="flex items-center text-gray-300 text-sm mb-4"
                  >
                    <Mail size={16} className="mr-2" />
                    {userProfile?.profile?.mockEmail}
                  </motion.div>
                  {userProfile?.profile?.bio && (
                    <motion.p
                      variants={itemVariants}
                      className="text-gray-300 text-sm text-center md:text-left mb-6 max-w-sm"
                    >
                      {userProfile.profile.bio}
                    </motion.p>
                  )}
                </div>
              </div>
              <motion.div
                className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6"
                variants={containerVariants}
              >
                {userProfile?.links?.map((link, index) => (
                  <motion.div key={index} variants={itemVariants}>
                    <SocialLink
                      platform={link.provider}
                      username={link.url.split("/").pop() || ""}
                      url={link.url}
                    />
                  </motion.div>
                ))}
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
