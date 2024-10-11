import { Github, Linkedin } from "lucide-react";
import toast from "react-hot-toast";
import { FaDiscord } from "react-icons/fa";

const navigation = [
  {
    name: "GitHub",
    href: "https://github.com/itsKrish01",
    icon: Github,
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/in/krish-t-138400217/",
    icon: Linkedin,
  },
  {
    name: "Discord",
    username: "itsKrish01",
    icon: FaDiscord,
    copyable: true,
  },
];

export function Footer() {
  const handleDiscordClick = (username: string) => {
    navigator.clipboard
      .writeText(username)
      .then(() => {
        toast.success("Discord username copied to clipboard!", {
          duration: 2000,
          position: "bottom-center",
          icon: null,
        });
      })
      .catch(() => {
        toast.error("Failed to copy username");
      });
  };

  return (
    <footer className="bg-white">
      <div className="mx-auto max-w-7xl px-6 py-12 md:flex md:items-center md:justify-between lg:px-8">
        <div className="flex justify-center space-x-6 md:order-2">
          {navigation.map((item) => (
            <div key={item.name}>
              {item.copyable ? (
                <button
                  onClick={() => handleDiscordClick(item.username)}
                  className="text-gray-400 hover:text-gray-500 cursor-pointer"
                  title={`Copy Discord: ${item.username}`}
                >
                  <span className="sr-only">{item.name}</span>
                  <item.icon className="h-6 w-6" />
                </button>
              ) : (
                <a
                  href={item.href}
                  className="text-gray-400 hover:text-gray-500"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="sr-only">{item.name}</span>
                  <item.icon className="h-6 w-6" />
                </a>
              )}
            </div>
          ))}
        </div>
        <div className="mt-8 md:order-1 md:mt-0">
          <p className="text-center text-xs leading-5 text-gray-500">
            &copy; {new Date().getFullYear()} Linker Profile, Inc. All rights
            reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
