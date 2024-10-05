import { ActionFunction, json } from "@remix-run/node";
import { requireUserId } from "~/utils/auth.server";
import { prisma } from "~/utils/prisma.server";
import cuid from "cuid";


export const action: ActionFunction = async ({ request }) => {
  const userId = await requireUserId(request);
  const formData = await request.formData();
  const action = formData.get("action") as string;
  const id = formData.get("id") as string;
  const provider = formData.get("provider") as string;
  const url = formData.get("url") as string;

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { links: true }
    });

    if (!user) {
      return json({ error: "User not found" }, { status: 404 });
    }

    let updatedLinks = [...user.links];

    switch (action) {
      case "add":
        if (!provider || !url) {
          return json({ error: "Missing required fields for new link" }, { status: 400 });
        }
        updatedLinks.push({ id: cuid(), provider, url });
        break;

      case "remove":
        if (!id) {
          return json({ error: "Missing ID for link removal" }, { status: 400 });
        }
        updatedLinks = updatedLinks.filter(link => link.id !== id);
        break;

      case "update":
        if (!id) {
          return json({ error: "Missing ID for link update" }, { status: 400 });
        }
        updatedLinks = updatedLinks.map(link => {
          if (link.id === id) {
            return {
              ...link,
              ...(provider && { provider }),
              ...(url && { url })
            };
          }
          return link;
        });
        break;

      default:
        return json({ error: "Invalid action" }, { status: 400 });
    }

    // Update the user with the modified links array
    await prisma.user.update({
      where: { id: userId },
      data: { links: updatedLinks },
    });

    return json({ success: true, links: updatedLinks });
  } catch (error) {
    console.error("Error updating links:", error);
    return json({ error: "Failed to update links" }, { status: 500 });
  }
};