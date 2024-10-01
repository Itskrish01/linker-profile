import {
  ActionFunction,
  json,
  LoaderFunction,
  MetaFunction,
  redirect,
} from "@remix-run/node";
import { Link, useActionData, useNavigation } from "@remix-run/react";
import { useState, useEffect } from "react";
import { FormField } from "~/components/form-field";
import { Layout } from "~/components/layout";
import { getUser, register } from "~/utils/auth.server";
import {
  validateEmail,
  validateName,
  validatePassword,
} from "~/utils/validators.server";

export const loader: LoaderFunction = async ({ request }) => {
  return (await getUser(request)) ? redirect("/") : null;
};

export const action: ActionFunction = async ({ request }) => {
  const form = await request.formData();
  const email = form.get("email");
  const password = form.get("password");
  const firstName = form.get("firstName");
  const lastName = form.get("lastName");
  const username = form.get("username");

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    typeof firstName !== "string" ||
    typeof lastName !== "string" ||
    typeof username !== "string"
  ) {
    return json({ error: `All fields are required!` }, { status: 400 });
  }

  const errors = {
    email: validateEmail(email),
    password: validatePassword(password),
    firstName: validateName(firstName as string),
    lastName: validateName(lastName as string),
    username: validateName(username as string),
  };

  if (Object.values(errors).some(Boolean)) {
    return json(
      {
        errors,
        fields: { email, password, firstName, lastName, username },
      },
      { status: 400 }
    );
  }

  try {
    return await register({
      email,
      password,
      firstName,
      lastName,
      username,
    });
  } catch (error) {
    return json({ error: error.message }, { status: 500 });
  }
};

export default function Signup() {
  const actionData = useActionData<any>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";
  const [formData, setFormData] = useState({
    email: actionData?.fields?.email || "",
    password: actionData?.fields?.password || "",
    firstName: actionData?.fields?.firstName || "",
    lastName: actionData?.fields?.lastName || "",
    username: actionData?.fields?.username || "",
  });
  const [errors, setErrors] = useState(actionData?.errors || {});
  const [formError, setFormError] = useState(actionData?.error || "");

  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement>,
    field: string
  ) => {
    setFormData((form) => ({ ...form, [field]: event.target.value }));
  };

  return (
    <Layout>
      <div className="bg-white dark:bg-dark rounded-lg shadow-xl px-4 py-8 md:p-8 w-full max-w-md">
        <h2 className="text-3xl font-bold text-center mb-8 text-dark dark:text-white">
          Create an Account
        </h2>

        <form method="POST" className="space-y-4">
          <div className="text-xs font-semibold text-center tracking-wide text-red-500 w-full">
            {formError}
          </div>
          <FormField
            htmlFor="username"
            placeholder="yourusername123"
            label="Username"
            onChange={(e) => handleInputChange(e, "username")}
            value={formData.username}
            error={errors?.username}
          />
          <FormField
            htmlFor="firstName"
            label="First Name"
            placeholder="John"
            onChange={(e) => handleInputChange(e, "firstName")}
            value={formData.firstName}
            error={errors?.firstName}
          />
          <FormField
            htmlFor="lastName"
            placeholder="Doe"
            label="Last Name"
            onChange={(e) => handleInputChange(e, "lastName")}
            value={formData.lastName}
            error={errors?.lastName}
          />
          <FormField
            htmlFor="email"
            placeholder="examle@example.com"
            label="Email"
            value={formData.email}
            onChange={(e) => handleInputChange(e, "email")}
            error={errors?.email}
          />
          <FormField
            htmlFor="password"
            placeholder="********"
            type="password"
            label="Password"
            value={formData.password}
            onChange={(e) => handleInputChange(e, "password")}
            error={errors?.password}
          />

          <div className="w-full text-center">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 ${
                isSubmitting ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              {isSubmitting ? "Signing Up..." : "Sign Up"}
            </button>
          </div>
        </form>
        <div className="mt-6 text-center">
          <p className="text-sm text-dark dark:text-white">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-indigo-600 hover:text-indigo-500"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </Layout>
  );
}

export const meta: MetaFunction = () => {
  return [
    { title: "Signup - Linker" },
    { name: "description", content: "Sign up to your Linker account." },
  ];
};
