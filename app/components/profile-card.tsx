import { motion } from "framer-motion";
import { Card, CardContent } from "~/components/ui/card";
import {
  Eye,
  LinkIcon,
  Mail,
  MapPin,
  Briefcase,
  GraduationCap,
  User,
} from "lucide-react";
import SocialLink from "./social-link";
import { Link, Profile, User as UserType } from "@prisma/client";
import { gradients } from "~/lib/constants";
import { formattedNumber } from "~/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "~/components/ui/tooltip";

interface profile extends UserType {
  profile: Profile;
  links: Link[];
}

export const ProfileCard = ({ userProfile }: { userProfile: profile }) => {
  const gradientClass =
    gradients.find((g) => g.id === userProfile.profile?.gradientId)?.class ||
    "from-blue-400 to-cyan-500";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full sm:max-w-4xl sm:mx-auto sm:p-0"
    >
      <Card className="border-none shadow-xl sm:rounded-xl overflow-hidden">
        <div
          className={`bg-gradient-to-r ${gradientClass} h-32 sm:h-40 relative`}
        >
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <motion.div
                  className="absolute top-4 right-4 bg-black/20 backdrop-blur-sm rounded-full px-3 py-1.5 flex items-center"
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  <Eye size={16} className="mr-1.5 text-white" />
                  <span className="text-sm text-white font-medium">
                    {formattedNumber(userProfile?.views || 0)}
                  </span>
                </motion.div>
              </TooltipTrigger>
              <TooltipContent className="dark:bg-darkSecondary border-none bg-lightSecondary">
                <p>{userProfile?.views} profile views</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <CardContent className="relative dark:bg-darkSecondary">
          <motion.div
            className="absolute -top-16 left-6 sm:left-4 flex items-end gap-4"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <img
              src={userProfile.profile?.imageUrl || "./placeholder.jpg"}
              alt={`${userProfile.profile?.firstName} ${userProfile.profile?.lastName}`}
              className="w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-[#1a1a1a] shadow-lg object-cover"
            />
          </motion.div>

          <div className="sm:pt-20 pt-10 pb-6">
            <div className="mb-6">
              <h1 className="text-2xl font-bold mb-1">
                {userProfile.profile?.firstName} {userProfile.profile?.lastName}
              </h1>
              <p className="text-dark dark:text-light text-sm">
                {userProfile.profile?.bio || "No bio available."}
              </p>
            </div>

            <div className="grid gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {userProfile.profile?.mockEmail && (
                  <div className="dark:bg-darkPrimary bg-lightSecondary rounded-lg px-4 py-3">
                    <div className="flex items-center mb-1">
                      <Mail
                        size={18}
                        className="dark:text-light text-dark flex-shrink-0"
                      />
                      <h3 className="ml-2 text-sm font-semibold dark:text-light text-dark">
                        Email
                      </h3>
                    </div>
                    <p className="text-sm text-dark/70 dark:text-white">
                      {userProfile.profile.mockEmail}
                    </p>
                  </div>
                )}

                {userProfile.profile?.website && (
                  <div className="dark:bg-darkPrimary bg-lightSecondary rounded-lg px-4 py-3">
                    <div className="flex items-center mb-1">
                      <LinkIcon
                        size={18}
                        className="dark:text-light text-dark flex-shrink-0"
                      />
                      <h3 className="ml-2 text-sm font-semibold dark:text-light text-dark">
                        Website
                      </h3>
                    </div>
                    <a
                      href={userProfile.profile.website}
                      className="text-sm text-indigo-500 truncate block"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {userProfile.profile.website}
                    </a>
                  </div>
                )}

                {userProfile.profile?.location && (
                  <div className="dark:bg-darkPrimary bg-lightSecondary rounded-lg px-4 py-3">
                    <div className="flex items-center mb-1">
                      <MapPin
                        size={18}
                        className="dark:text-light text-dark flex-shrink-0"
                      />
                      <h3 className="ml-2 text-sm font-semibold dark:text-light text-dark">
                        Location
                      </h3>
                    </div>
                    <p className="text-sm text-dark/70 dark:text-white">
                      {userProfile.profile.location}
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
                {userProfile.profile?.education && (
                  <div className="dark:bg-darkPrimary bg-lightSecondary rounded-lg px-4 py-3">
                    <div className="flex items-center mb-1">
                      <GraduationCap
                        size={18}
                        className="dark:text-light text-dark flex-shrink-0"
                      />
                      <h3 className="ml-2 text-sm font-semibold dark:text-light text-dark">
                        Education
                      </h3>
                    </div>
                    <p className="text-sm text-dark/70 dark:text-white">
                      {userProfile.profile.education}
                    </p>
                  </div>
                )}

                {userProfile.profile?.work && (
                  <div className="dark:bg-darkPrimary bg-lightSecondary rounded-lg px-4 py-3">
                    <div className="flex items-center mb-1">
                      <Briefcase
                        size={18}
                        className="dark:text-light text-dark flex-shrink-0"
                      />
                      <h3 className="ml-2 text-sm font-semibold dark:text-light text-dark">
                        Work
                      </h3>
                    </div>
                    <p className="text-sm text-dark/70 dark:text-white">
                      {userProfile.profile.work}
                    </p>
                  </div>
                )}

                {userProfile.profile?.pronouns && (
                  <div className="dark:bg-darkPrimary bg-lightSecondary rounded-lg px-4 py-3">
                    <div className="flex items-center mb-1">
                      <User
                        size={18}
                        className="dark:text-light text-dark flex-shrink-0"
                      />
                      <h3 className="ml-2 text-sm font-semibold dark:text-light text-dark">
                        Pronouns
                      </h3>
                    </div>
                    <p className="text-sm text-dark/70 dark:text-white">
                      {userProfile.profile.pronouns}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      {userProfile.links &&
        userProfile.links.length > 0 &&
        userProfile.links.map((link, index) => (
          <SocialLink
            className="mt-2 mr-2"
            key={index}
            platform={link.provider}
            username={link.url.split("/").pop() || ""}
            url={link.url}
          />
        ))}
    </motion.div>
  );
};
