import {
  ActionFunction,
  json,
  LoaderFunction,
  MetaFunction,
  redirect,
} from "@remix-run/node";
import { Link, useActionData, useNavigation } from "@remix-run/react";
import { useState } from "react";
import { FormField } from "~/components/form-field";
import { Layout } from "~/components/layout";
import { Card } from "~/components/ui/card";
import { getUser, login } from "~/utils/auth.server";
import { validateEmail, validatePassword } from "~/utils/validators.server";

export const loader: LoaderFunction = async ({ request }) => {
  return (await getUser(request)) ? redirect("/") : null;
};

export const action: ActionFunction = async ({ request }) => {
  const form = await request.formData();
  const email = form.get("email");
  const password = form.get("password");

  if (typeof email !== "string" || typeof password !== "string") {
    return json({ error: `Invalid Form Data` }, { status: 400 });
  }

  const errors = {
    email: validateEmail(email),
    password: validatePassword(password),
  };

  if (Object.values(errors).some(Boolean))
    return json(
      {
        errors,
        fields: { email, password },
      },
      { status: 400 }
    );

  return await login({ email, password });
};

export default function Login() {
  const actionData = useActionData<any>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";
  const [formData, setFormData] = useState({
    email: actionData?.fields?.email || "",
    password: actionData?.fields?.password || "",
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
      <Card className="dark:bg-dark bg-lightPrimary rounded-lg shadow-xl p-4 md:p-8 w-full max-w-md ">
        <h2 className="text-3xl font-bold text-center mb-8 text-dark dark:text-white">
          Sign In
        </h2>

        <form method="POST" className="space-y-4">
          <div className="text-xs font-semibold text-center tracking-wide text-red-500 w-full">
            {formError}
          </div>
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
            type="password"
            label="Password"
            placeholder="********"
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
              Sign In
            </button>
          </div>
        </form>
        <div className="mt-6 text-center">
          <p className="text-sm text-dark dark:text-white">
            Create an account?{" "}
            <Link
              to="/signup"
              className="font-medium text-indigo-600 dark:text-indigo-300 hover:text-indigo-500"
            >
              Sign up
            </Link>
          </p>
        </div>
      </Card>
    </Layout>
  );
}

export const meta: MetaFunction = () => {
  return [
    { title: "Login - Linker" },
    { name: "description", content: "Login to your Linker Profile account." },
  ];
};
