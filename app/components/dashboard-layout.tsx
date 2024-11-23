import React, { useState } from "react";
import {
  LinkIcon,
  UserCircle,
  Menu,
  LogOutIcon,
  Palette,
  Copy,
} from "lucide-react";
import { Button } from "./ui/button";
import { Form, useLocation, useNavigate } from "@remix-run/react";
import { cn } from "~/lib/utils";
import { ModeToggle } from "./theme-toggle";
import { useTheme } from "remix-themes";
import { useUser } from "~/hooks/useUser";

const navLinks = [
  {
    to: "/dashboard/links",
    icon: <LinkIcon className="w-4 h-4" />,
    text: "Links",
  },
  {
    to: "/dashboard/profile",
    icon: <UserCircle className="w-4 h-4" />,
    text: "Profile Details",
  },
  {
    to: "/dashboard/decoration",
    icon: <Palette className="w-4 h-4" />,
    text: "Decoration",
  },
];

const NavButton = ({ to, icon, text, onClick, isActive }) => (
  <Button
    variant="ghost"
    onClick={onClick}
    className={cn(
      "text-base font-semibold px-4 sm:px-8 text-dark dark:text-white py-3 sm:py-6 rounded-xl hover:bg-dark/10 dark:hover:bg-darkPrimary dark:hover:text-white w-full sm:w-auto",
      isActive && "bg-dark/20 dark:bg-dark/30 dark:text-white"
    )}
  >
    <span className="hidden sm:inline-block mr-2">{icon}</span>
    {text}
  </Button>
);

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [theme] = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user: userProfile } = useUser();

  const handleNavClick = (to) => {
    navigate(to);
    setIsMenuOpen(false);
  };

  return (
    <div className="container mx-auto md:p-4 max-w-7xl">
      <header className="bg-lightPrimary dark:bg-darkSecondary md:rounded-2xl">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4">
          <div className="flex items-center space-x-2">
            {theme === "dark" ? (
              <img
                src="/white-logo.png"
                className="sm:h-14 h-10"
                alt="Linker profile"
              />
            ) : (
              <img
                src="/logo-black.png"
                className="sm:h-14 h-10"
                alt="Linker profile"
              />
            )}
          </div>
          <div className="sm:hidden flex items-center">
            <ModeToggle />
            <Button
              variant="ghost"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2"
            >
              <Menu className="w-6 h-6" />
            </Button>
          </div>
          <div className="hidden sm:flex items-center sm:space-x-2">
            {navLinks.map((link) => (
              <NavButton
                key={link.to}
                {...link}
                onClick={() => handleNavClick(link.to)}
                isActive={location.pathname === link.to}
              />
            ))}
          </div>
          <nav className="hidden sm:flex items-center space-x-2">
            <a
              href={
                "https://linker-profile.vercel.app/" + userProfile?.username
              }
              target="_blank"
              rel="noopener noreferrer"
              title="Preview"
              className="border-dark text-base text-dark font-semibold hover:bg-dark/20 hover:text-darkPrimary dark:border-white/40 dark:text-white dark:hover:bg-dark dark:hover:text-white px-6 py-3 rounded-xl"
            >
              View card
            </a>

            <Form action="/logout" method="post">
              <Button
                type="submit"
                size="icon"
                variant="ghost"
                onClick={() => navigate("/preview")}
              >
                <LogOutIcon className="w-5 h-5 text-red-500" />
              </Button>
            </Form>
            <ModeToggle />
          </nav>
        </div>
        {isMenuOpen && (
          <nav className="sm:hidden flex flex-col space-y-2 p-4">
            {navLinks.map((link) => (
              <NavButton
                key={link.to}
                {...link}
                onClick={() => handleNavClick(link.to)}
                isActive={location.pathname === link.to}
              />
            ))}
            <a
              href={
                "https://linker-profile.vercel.app/" + userProfile?.username
              }
              target="_blank"
              rel="noopener noreferrer"
              title="Preview"
              className="border-dark text-base text-dark font-semibold hover:bg-dark/20 hover:text-darkPrimary dark:border-white/40 dark:text-white dark:hover:bg-dark dark:hover:text-white px-4 py-3 rounded-xl w-full"
            >
              Preview
            </a>
            <Form action="/logout" method="post">
              <Button
                type="submit"
                size="icon"
                variant="outline"
                onClick={() => navigate("/dashboard/profile")}
                className="border-red-600 text-base font-semibold text-red-600 hover:bg-purple-50 hover:text-red-600 dark:border-red-400 dark:text-red-400  dark:hover:text-red-300 px-4 py-3 rounded-xl w-full"
              >
                <LogOutIcon className="w-5 h-5 text-red-500" />
                <span className="ml-2">Logout</span>
              </Button>
            </Form>
          </nav>
        )}
      </header>
      <main className="flex-grow mt-4">{children}</main>
    </div>
  );
}
