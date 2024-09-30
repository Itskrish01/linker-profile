import { ActionFunction, json, redirect } from "@remix-run/node";
import { requireUserId } from "~/utils/auth.server";
import { prisma } from "~/utils/prisma.server";

export const action: ActionFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  if (userId === null) return redirect("/login");

  const formData = await request.formData();
  const file = String(formData.get("imageUrl") as string);

  if (!file) {
    return json({ error: "No image provided" }, { status: 400 });
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        profile: {
          update: {
            imageUrl: file,
          },
        },
      },
    });
    return json({ message: "Image uploaded successfully" });
  } catch (error) {
    console.error("Error uploading image:", error);
    return json({ error: "Failed to upload image" }, { status: 500 });
  }
};
