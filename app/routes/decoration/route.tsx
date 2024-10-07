import { useLoaderData, useFetcher } from "@remix-run/react";
import { ActionFunctionArgs, json, LoaderFunction } from "@remix-run/node";
import { DashboardLayout } from "~/components/dashboard-layout";
import { Label } from "~/components/ui/label";
import { CheckIcon, Loader2 } from "lucide-react";
import { requireUserId } from "~/utils/auth.server";
import { prisma } from "~/utils/prisma.server";
import { gradients } from "~/lib/constants";

export const loader: LoaderFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { profile: { select: { gradientId: true } } },
  });
  return json({ currentGradientId: user?.profile?.gradientId });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const userId = await requireUserId(request);
  const formData = await request.formData();
  const gradientId = String(formData.get("gradientId") as string);

  if (!gradientId) return;

  await prisma.user.update({
    where: { id: userId },
    data: { profile: { update: { gradientId } } },
  });

  return json({ success: true });
};

const GradientCard = ({
  gradient,
  isSelected,
  onSelect,
  isLoading,
}: {
  gradient: { id: string; class: string; name: string };
  isSelected: boolean;
  onSelect: (gradientId: string) => void;
  isLoading: boolean;
}) => (
  <button
    onClick={() => !isLoading && onSelect(gradient.id)}
    disabled={isLoading}
    className={`group relative w-full hover:scale-105 h-28 sm:h-24 rounded-xl overflow-hidden transition-all duration-300 ${
      isSelected
        ? "ring-2 ring-blue-500 shadow-lg"
        : "hover:scale-102 hover:shadow-md"
    } ${isLoading ? "opacity-75 cursor-not-allowed" : ""}`}
  >
    <div
      className={`absolute inset-0 bg-gradient-to-r ${gradient.class}`}
    ></div>

    <div className="absolute inset-0 flex items-center justify-center">
      <span className="text-white text-shadow font-medium text-base">
        {gradient.name}
      </span>
    </div>
    {isSelected && (
      <div
        className={`absolute top-3 right-3 bg-white rounded-full p-1.5 shadow-md ${
          isLoading ? "animate-pulse" : ""
        }`}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
        ) : (
          <CheckIcon className="w-4 h-4 text-blue-500" />
        )}
      </div>
    )}
  </button>
);

export default function GradientSelector() {
  const { currentGradientId } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();

  const handleSelect = (gradientId: string) => {
    fetcher.submit({ gradientId }, { method: "post" });
  };

  const isSubmitting = fetcher.state === "submitting";

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto">
        <div className="bg-lightPrimary dark:bg-darkSecondary rounded-xl p-5 sm:p-6 md:p-8 lg:p-10 shadow-lg space-y-6 sm:space-y-8">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-dark dark:text-white">
                Select Your Gradient
              </h2>
              {isSubmitting && (
                <div className="flex items-center gap-2 text-blue-500 bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-lg">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-sm font-medium">Updating...</span>
                </div>
              )}
            </div>
            <p className="text-base text-dark/80 dark:text-light/80 max-w-2xl">
              Choose a gradient to personalize your profile appearance. Select
              from our curated collection of beautiful gradients.
            </p>
          </div>

          <div className="space-y-4">
            <Label
              htmlFor="gradient-selector"
              className="text-base font-semibold text-dark dark:text-light"
            >
              Profile Gradient
            </Label>
            <div
              className={`grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 transition-all duration-200 ${
                isSubmitting ? "opacity-75" : "opacity-100"
              }`}
              id="gradient-selector"
            >
              {gradients.map((gradient) => (
                <GradientCard
                  key={gradient.id}
                  gradient={gradient}
                  isSelected={currentGradientId === gradient.id}
                  onSelect={handleSelect}
                  isLoading={isSubmitting}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export const meta = () => {
  return [
    { title: "Select Gradient - Linker" },
    {
      name: "description",
      content: "Choose a gradient to personalize your profile appearance.",
    },
  ];
};
