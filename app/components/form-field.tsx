import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface FormFieldProps {
  htmlFor: string;
  label: string;
  type?: string;
  value: any;
  onChange?: (...args: any) => any;
  error?: string;
  placeholder?: string;
}

export function FormField({
  htmlFor,
  label,
  type = "text",
  value,
  onChange = () => {},
  error = "",
  placeholder,
}: FormFieldProps) {
  const [errorText, setErrorText] = useState(error);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldType, setFieldType] = useState(type);

  useEffect(() => {
    setErrorText(error);
  }, [error]);

  useEffect(() => {
    if (type === "password") {
      setFieldType(showPassword ? "text" : "password");
    }
  }, [showPassword, type]);

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="mb-4">
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-gray-700"
      >
        {label}
      </label>
      <div className="mt-1 relative">
        <input
          onChange={(e) => {
            onChange(e);
            setErrorText("");
          }}
          type={fieldType}
          placeholder={placeholder}
          id={htmlFor}
          name={htmlFor}
          className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          value={value}
        />
        {type === "password" && (
          <button
            type="button"
            onClick={togglePasswordVisibility}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-500"
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Eye className="h-5 w-5" aria-hidden="true" />
            )}
            <span className="sr-only">
              {showPassword ? "Hide password" : "Show password"}
            </span>
          </button>
        )}
      </div>
      {errorText && (
        <p
          className="mt-2 text-sm text-red-600"
          id={`${htmlFor}-error`}
          aria-live="assertive"
        >
          {errorText}
        </p>
      )}
    </div>
  );
}
