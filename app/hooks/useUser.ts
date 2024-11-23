import { useRouteLoaderData } from "@remix-run/react";
import { type SerializeFrom } from "@remix-run/node";
import { User } from "@prisma/client";

type RootLoaderData = {
  theme: string;
  user: User | null;
};

export function useUser() {
  const data = useRouteLoaderData("root") as SerializeFrom<RootLoaderData>;

  return {
    user: data?.user,
    isAuthenticated: !!data?.user,

    // Helper methods
    isLoading: false, // Since Remix handles loading states

    // Type guards
    hasProfile: () => !!data?.user?.profile,
    hasLinks: () => (data?.user?.links?.length ?? 0) > 0,

    // Utility methods
    getFullName: () => {
      if (!data?.user?.profile) return null;
      return `${data.user.profile.firstName} ${data.user.profile.lastName}`.trim();
    },

    getJoinedDate: () => {
      if (!data?.user?.createdAt) return null;
      return new Date(data.user.createdAt).toLocaleDateString();
    },

    // Stats
    getTotalViews: () => data?.user?.views ?? 0,
    getTotalLinks: () => data?.user?.links?.length ?? 0,
  };
}
