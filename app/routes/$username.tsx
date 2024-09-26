import { json, LoaderFunction, MetaFunction, redirect } from "@remix-run/node";
import { Link, useLoaderData } from "@remix-run/react";
import SocialLink from "~/components/social-link";
import { Card, CardContent } from "~/components/ui/card";
import { prisma } from "~/utils/prisma.server";
import { ExternalLink, Hexagon, Mail } from "lucide-react";
import { motion, useAnimation } from "framer-motion";
import { useEffect } from "react";

export const loader: LoaderFunction = async ({ params }) => {
  const username = params.username;
  if (!username) {
    return redirect("/");
  }
  const userProfile = await prisma.user.findUnique({
    where: { username: username },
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
  const controls = useAnimation();

  useEffect(() => {
    controls.start("visible");
  }, [controls]);

  const containerVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        delayChildren: 0.3,
        staggerChildren: 0.1,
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 relative overflow-hidden flex items-center justify-center p-4">
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        {[...Array(50)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute text-white text-opacity-5"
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
      <motion.div
        className="absolute top-4 right-4 z-20"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Link
          to="/"
          className="flex items-center space-x-1 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-full text-white text-sm transition-colors duration-200 shadow-lg"
          title="Create your own card"
        >
          <span>Create your card</span>
          <ExternalLink size={16} />
        </Link>
      </motion.div>
      <main className="relative z-10 w-full max-w-lg mx-auto">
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

export const meta: MetaFunction = ({ data, params, location }) => {
  return [
    { title: params.username + " - Profile on Linker" || "Profile" },
    {
      name: "description",
      content: `Check out this cool card, created by ${params.username}, using Linker.`,
    },
    {
      name: "twitter:description",
      content: `Check out this cool card, created by ${params.username}, using Linker.`,
    },
    {
      property: "og:description",
      content: `Check out this cool card, created by ${params.username}, using Linker.`,
    },
    {
      property: "og:url",
      content: "https://linker-profile.vercel.app" + "/" + params.username,
    },
    {
      name: "twitter:url",
      content: "https://linker-profile.vercel.app" + "/" + params.username,
    },
    {
      name: "twitter:title",
      content: params.username + " - Profile on Linker" || "Profile",
    },
    { name: "twitter:card", content: "summary_large_image" },
    {
      name: "twitter:image",
      content:
        "https://utfs.io/f/UYkMrjQluS0TAYfG8VNl1Xms8ukbU5D07ihYKdSoFtxZQcyW",
    },
    { property: "og:url", content: "https://linker-profile.vercel.app/" },
    {
      property: "og:image",
      content:
        "https://utfs.io/f/UYkMrjQluS0TAYfG8VNl1Xms8ukbU5D07ihYKdSoFtxZQcyW",
    },
  ];
};
