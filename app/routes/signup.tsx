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
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { cn } from "~/lib/utils";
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

export default function ModernSignupForm() {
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
      <div className="max-w-md w-full mx-auto rounded-2xl p-4 md:p-8 shadow-input bg-white dark:bg-black">
        <h2 className="font-bold text-xl text-neutral-800 dark:text-neutral-200">
          Create Your Account
        </h2>
        <p className="text-neutral-600 text-sm max-w-sm mt-2 dark:text-neutral-300">
          Join us today and get access to all features
        </p>

        <form method="POST" className="my-8">
          <div className="text-xs font-semibold text-center tracking-wide text-red-500 w-full mb-4">
            {formError}
          </div>

          <div className="flex flex-col md:flex-row space-y-2 md:space-y-0 md:space-x-2 mb-4">
            <LabelInputContainer>
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                name="firstName"
                placeholder="John"
                type="text"
                value={formData.firstName}
                onChange={(e) => handleInputChange(e, "firstName")}
                className={errors?.firstName ? "border-red-500" : ""}
              />
              {errors?.firstName && (
                <span className="text-xs text-red-500">{errors.firstName}</span>
              )}
            </LabelInputContainer>
            <LabelInputContainer>
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                name="lastName"
                placeholder="Doe"
                type="text"
                value={formData.lastName}
                onChange={(e) => handleInputChange(e, "lastName")}
                className={errors?.lastName ? "border-red-500" : ""}
              />
              {errors?.lastName && (
                <span className="text-xs text-red-500">{errors.lastName}</span>
              )}
            </LabelInputContainer>
          </div>

          <LabelInputContainer className="mb-4">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              name="username"
              placeholder="johndoe123"
              type="text"
              value={formData.username}
              onChange={(e) => handleInputChange(e, "username")}
              className={errors?.username ? "border-red-500" : ""}
            />
            {errors?.username && (
              <span className="text-xs text-red-500">{errors.username}</span>
            )}
          </LabelInputContainer>

          <LabelInputContainer className="mb-4">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              name="email"
              placeholder="john@example.com"
              type="email"
              value={formData.email}
              onChange={(e) => handleInputChange(e, "email")}
              className={errors?.email ? "border-red-500" : ""}
            />
            {errors?.email && (
              <span className="text-xs text-red-500">{errors.email}</span>
            )}
          </LabelInputContainer>

          <LabelInputContainer className="mb-8">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              placeholder="••••••••"
              type="password"
              value={formData.password}
              onChange={(e) => handleInputChange(e, "password")}
              className={errors?.password ? "border-red-500" : ""}
            />
            {errors?.password && (
              <span className="text-xs text-red-500">{errors.password}</span>
            )}
          </LabelInputContainer>

          <button
            className="bg-gradient-to-br relative group/btn from-black dark:from-zinc-900 dark:to-zinc-900 to-neutral-600 block dark:bg-zinc-800 w-full text-white rounded-md h-10 font-medium shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_var(--zinc-800)_inset,0px_-1px_0px_0px_var(--zinc-800)_inset] disabled:opacity-50"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating Account..." : "Sign up →"}
            <BottomGradient />
          </button>

          <div className="bg-gradient-to-r from-transparent via-neutral-300 dark:via-neutral-700 to-transparent my-8 h-[1px] w-full" />

          <div className="mt-6 text-center">
            <p className="text-sm text-neutral-600 dark:text-neutral-300">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-medium text-neutral-700 dark:text-neutral-200 hover:text-neutral-900 dark:hover:text-white"
              >
                Sign In
              </Link>
            </p>
          </div>
        </form>
      </div>
    </Layout>
  );
}

const BottomGradient = () => {
  return (
    <>
      <span className="group-hover/btn:opacity-100 block transition duration-500 opacity-0 absolute h-px w-full -bottom-px inset-x-0 bg-gradient-to-r from-transparent via-cyan-500 to-transparent" />
      <span className="group-hover/btn:opacity-100 blur-sm block transition duration-500 opacity-0 absolute h-px w-1/2 mx-auto -bottom-px inset-x-10 bg-gradient-to-r from-transparent via-indigo-500 to-transparent" />
    </>
  );
};

const LabelInputContainer = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <div className={cn("flex flex-col space-y-2 w-full", className)}>
      {children}
    </div>
  );
};

export const meta: MetaFunction = () => {
  return [
    { title: "Signup - Linker" },
    { name: "description", content: "Sign up to your Linker account." },
  ];
};
