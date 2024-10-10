import bcrypt from "bcryptjs";
import type { RegisterForm } from "./types.server";
import { prisma } from "./prisma.server";

export const createUser = async (user: RegisterForm) => {
  const passwordHash = await bcrypt.hash(user.password, 10);
  const newUser = await prisma.user.create({
    data: {
      email: user.email.toLowerCase().trim(),
      password: passwordHash,
      username: user.username.trim().toLowerCase(),
      views: 0,
      profile: {
        firstName: user.firstName,
        lastName: user.lastName,
        mockEmail: "",
        imageUrl: "",
        bio: "",
        education: "",
        work: "",
        location: "",
        pronouns: "",
        website: "",
      },
    },
  });
  return { id: newUser.id, email: user.email };
};
