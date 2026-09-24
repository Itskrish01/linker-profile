import { useNavigate } from "@remix-run/react";
import { useEffect } from "react";

export default function Logout() {
  const navigate = useNavigate();
  useEffect(() => {
    import("~/lib/auth-actions.client")
      .then(({ signOutUser }) => signOutUser())
      .finally(() => navigate("/", { replace: true }));
  }, [navigate]);
  return (
    <main className="grid min-h-screen place-items-center bg-paper">
      <p className="font-display text-heading-sm text-slate">
        Signing <em>out</em>…
      </p>
    </main>
  );
}
