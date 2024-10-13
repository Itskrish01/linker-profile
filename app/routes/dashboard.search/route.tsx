import { json, type ActionFunction } from "@remix-run/node";
import { Form, Link, useActionData, useNavigation } from "@remix-run/react";
import { DashboardLayout } from "~/components/dashboard-layout";
import { prisma } from "~/utils/prisma.server";
type SearchCriteria = "username" | "email";
export const action: ActionFunction = async ({ request }) => {
  const formData = await request.formData();
  const searchCriteria = formData.get("searchCriteria") as SearchCriteria;
  const searchTerm = formData.get("searchTerm") as string;
  let foundUser = "";
  try {
    if (searchCriteria === "username") {
      const res = await prisma.user.findUnique({
        where: {
          username: searchTerm,
        },
        select: {
          username: true,
        },
      });
      res?.username ? (foundUser = res.username) : null;
    } else if (searchCriteria === "email") {
      const res = await prisma.user.findFirst({
        where: {
          email: searchTerm,
        },
        select: {
          username: true,
        },
      });
      res?.username ? (foundUser = res.username) : null;
    }
  } catch (err) {
    console.log("error : " + err);
    return null;
  }

  return json({ success: true, foundUser: foundUser });
};

export default function UserSearch() {
  const foundUser = useActionData<typeof action>();
  const navigation = useNavigation();

  const isSearching = navigation.state === "submitting";

  return (
    <DashboardLayout>
      <div className="p-4 max-w-md mx-auto">
        <h1 className="text-2xl font-bold mb-4 dark:text-light text-dark">
          User Search
        </h1>
        <Form method="post" className="space-y-4">
          <div className="flex space-x-2">
            <select
              name="searchCriteria"
              className="w-[180px] px-3 py-2 bg-white dark:bg-darkSecondary border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-darkSecondary focus:border-darkSecondary text-gray-900 dark:text-light">
              <option value="username">Username</option>
              <option value="email">Email</option>
            </select>
            <input
              type="text"
              name="searchTerm"
              className="flex-1 px-3 py-2 bg-white dark:bg-darkSecondary border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-darkSecondary focus:border-darkSecondary text-gray-900 dark:text-light placeholder:dark:text-light"
              placeholder="Enter search term"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-darkSecondary  text-white py-2 px-4 rounded-md hover:bg-darkPrimary focus:outline-none focus:ring-2 focus:ring-darkSecondary focus:ring-offset-2 disabled:opacity-50 dark:bg-lightPrimary dark:hover:bg-lightPrimary dark:text-dark"
            disabled={isSearching}>
            {isSearching ? "Searching..." : "Search"}
          </button>
        </Form>
        <div className="mt-10">
          {" "}
          <Link
            to={`/${foundUser?.foundUser}`}
            className={` ${
              !foundUser
                ? "hidden"
                : foundUser.foundUser
                ? "text-grey bg-light border-1 rounded-md w-fit h-fit p-2 "
                : "text-grey bg-light rounded-md w-fit h-fit p-2"
            }`}>
            {foundUser?.foundUser
              ? foundUser.foundUser
              : foundUser
              ? "no user found!"
              : null}
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}

export const meta = () => {
  return [
    { title: "Search an User" },
    {
      name: "description",
      content: "searh an user by their username",
    },
  ];
};
