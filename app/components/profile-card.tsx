import { motion } from "framer-motion";
import { Card, CardContent } from "./ui/card";
import { Calendar, Eye, LinkIcon, Mail, MapPin } from "lucide-react";
import SocialLink from "./social-link";
import { Link, Profile, User } from "@prisma/client";
import { gradients } from "~/lib/constants";
import { formattedNumber } from "~/lib/utils";

interface profile extends User {
  profile: Profile;
  links: Link[];
}

export const ProfileCard = ({ userProfile }: { userProfile: profile }) => {
  const gradientClass =
    gradients.find((g) => g.id === userProfile.profile?.gradientId)?.class ||
    "from-blue-400 to-cyan-500";

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Card className="bg-white dark:bg-darkSecondary border-none sm:shadow-lg rounded-none sm:rounded-lg overflow-hidden">
          <div
            className={`bg-gradient-to-r ${gradientClass} h-32 sm:h-48 relative`}
          >
            <div className="absolute bottom-2 right-2 bg-white dark:bg-darkSecondary rounded-full px-3 py-1 flex items-center shadow-md">
              <Eye
                size={16}
                className="mr-2 text-gray-600 dark:text-gray-300"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                {formattedNumber(userProfile?.views || 0)}
              </span>
            </div>
          </div>
          <CardContent className="relative pt-16 sm:pt-24 pb-8 px-4 sm:px-8">
            <motion.img
              src={
                userProfile.profile?.imageUrl
                  ? userProfile.profile.imageUrl
                  : "./placeholder.jpg"
              }
              alt={`${userProfile.profile?.firstName} ${userProfile.profile?.lastName}`}
              className="absolute -top-16 sm:-top-24 left-4 sm:left-8 w-24 h-24 sm:w-44 sm:h-44 rounded-full border-4 border-white shadow-lg object-cover"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.5 }}
            />

            <div className="mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold mb-2">
                {userProfile.profile?.firstName} {userProfile.profile?.lastName}
              </h1>
              <p className="text-dark dark:text-white">
                {userProfile.profile?.bio || "No bio available."}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm dark:text-white text-dark mb-6">
              {userProfile.profile?.location && (
                <div className="flex items-center">
                  <MapPin size={16} className="mr-2 flex-shrink-0" />
                  <span>{userProfile.profile.location}</span>
                </div>
              )}
              <div className="flex items-center">
                <Calendar size={16} className="mr-2 flex-shrink-0" />
                <span>
                  Joined on{" "}
                  {new Date(userProfile.createdAt).toLocaleDateString()}
                </span>
              </div>
              {userProfile.profile?.mockEmail && (
                <div className="flex items-center">
                  <Mail size={16} className="mr-2 flex-shrink-0" />
                  <span className="truncate">
                    {userProfile.profile.mockEmail}
                  </span>
                </div>
              )}
              {userProfile.profile?.website && (
                <div className="flex items-center">
                  <LinkIcon size={16} className="mr-2 flex-shrink-0" />
                  <a
                    href={userProfile.profile.website}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline truncate"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {userProfile.profile.website}
                  </a>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              {userProfile.profile?.education && (
                <div>
                  <h3 className="font-semibold mb-1">Education</h3>
                  <p className="text-dark dark:text-light">
                    {userProfile.profile.education}
                  </p>
                </div>
              )}
              {userProfile.profile?.pronouns && (
                <div>
                  <h3 className="font-semibold mb-1">Pronouns</h3>
                  <p className="text-dark dark:text-light">
                    {userProfile.profile.pronouns}
                  </p>
                </div>
              )}
              {userProfile.profile?.work && (
                <div>
                  <h3 className="font-semibold mb-1">Work</h3>
                  <p className="text-dark dark:text-light">
                    {userProfile.profile.work}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {userProfile.links && userProfile.links.length > 0 && (
        <motion.div
          className="mt-4 flex flex-wrap gap-2 sm:px-0 px-4 sm:justify-start justify-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          {userProfile?.links?.map((link, index) => (
            <div key={index}>
              <SocialLink
                platform={link.provider}
                username={link.url.split("/").pop() || ""}
                url={link.url}
              />
            </div>
          ))}
        </motion.div>
      )}
    </>
  );
};
