import { useLoaderData, useFetcher } from "@remix-run/react";
import { ActionFunctionArgs, json, LoaderFunction } from "@remix-run/node";
import { DashboardLayout } from "~/components/dashboard-layout";
import { Label } from "~/components/ui/label";
import { CheckIcon, Loader2 } from "lucide-react";
import { requireUserId } from "~/utils/auth.server";
import { prisma } from "~/utils/prisma.server";
import { cursorEffects, gradients } from "~/lib/constants";

export const loader: LoaderFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      profile: {
        select: {
          gradientId: true,
          cursorId: true,
        },
      },
    },
  });
  return json({
    currentGradientId: user?.profile?.gradientId,
    currentCursorId: user?.profile?.cursorId,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const userId = await requireUserId(request);
  const formData = await request.formData();
  const gradientId = formData.get("gradientId") as string;
  const cursorId = formData.get("cursorId") as string;

  if (!gradientId && !cursorId) return;

  const updateData: any = {};
  if (gradientId) updateData.gradientId = gradientId;
  if (cursorId) updateData.cursorId = cursorId;

  await prisma.user.update({
    where: { id: userId },
    data: {
      profile: {
        update: updateData,
      },
    },
  });

  return json({ success: true });
};

const CursorCard = ({
  cursor,
  isSelected,
  onSelect,
  isLoading,
}: {
  cursor: { id: string; name: string; class: string; preview: string };
  isSelected: boolean;
  onSelect: (cursorId: string) => void;
  isLoading: boolean;
}) => (
  <button
    onClick={() => !isLoading && onSelect(cursor.id)}
    disabled={isLoading}
    className={`group relative w-full hover:scale-105 h-24 rounded-xl overflow-hidden transition-all duration-300 ${
      isSelected
        ? "ring-2 ring-white shadow-lg"
        : "hover:scale-102 hover:shadow-md"
    } ${isLoading ? "opacity-75 cursor-not-allowed" : ""} 
    bg-light dark:bg-darkPrimary flex items-center justify-center`}
  >
    <div className="flex flex-col items-center gap-2">
      <span className="text-2xl">{cursor.preview}</span>
      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {cursor.name}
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
        ? "ring-2 ring-white shadow-lg"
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

export default function DecorationSelector() {
  const { currentGradientId, currentCursorId } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();

  const handleSelect = (type: "gradient" | "cursor", id: string) => {
    const formData = new FormData();
    formData.set(`${type}Id`, id);
    fetcher.submit(formData, { method: "post" });
  };

  const isSubmitting = fetcher.state === "submitting";

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto">
        <div className="bg-lightPrimary dark:bg-darkSecondary rounded-xl p-5 sm:p-6 md:p-8 lg:p-10 shadow-lg space-y-8">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-dark dark:text-white">
                Decoration
              </h2>
              {isSubmitting && (
                <div className="flex items-center gap-2 text-blue-500 bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-lg">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-sm font-medium">Updating...</span>
                </div>
              )}
            </div>
            <p className="text-base text-dark/80 dark:text-light/80 max-w-2xl">
              Add cool decoration to your card, and make them even better.
            </p>
          </div>

          <div className="space-y-4">
            <Label className="text-base font-semibold text-dark dark:text-light">
              Profile Gradient
            </Label>
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-6 lg:grid-cols-8 gap-4">
              {gradients.map((gradient) => (
                <GradientCard
                  key={gradient.id}
                  gradient={gradient}
                  isSelected={currentGradientId === gradient.id}
                  onSelect={(id) => handleSelect("gradient", id)}
                  isLoading={isSubmitting}
                />
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <Label className="text-base font-semibold text-dark dark:text-light">
              Cursor Effect
            </Label>
            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {cursorEffects.map((cursor) => (
                <CursorCard
                  key={cursor.id}
                  cursor={cursor}
                  isSelected={currentCursorId === cursor.id}
                  onSelect={(id) => handleSelect("cursor", id)}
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
