import {
  FaCodepen,
  FaDribbble,
  FaGithub,
  FaGitlab,
  FaLinkedin,
  FaStackOverflow,
  FaTwitter,
  FaYoutube,
} from "react-icons/fa";

interface Provider {
  value: string;
  label: string;
  icon: React.ReactNode;
}

export const providers: Provider[] = [
  {
    value: "github",
    label: "GitHub",
    icon: <FaGithub className="h-4 w-4" />,
  },
  {
    value: "gitlab",
    label: "GitLab",
    icon: <FaGitlab className="h-4 w-4" />,
  },
  {
    value: "stackoverflow",
    label: "Stack Overflow",
    icon: <FaStackOverflow className="h-4 w-4" />,
  },
  {
    value: "codepen",
    label: "CodePen",
    icon: <FaCodepen className="h-4 w-4" />,
  },
  {
    value: "twitter",
    label: "Twitter",
    icon: <FaTwitter className="h-4 w-4" />,
  },
  {
    value: "linkedin",
    label: "LinkedIn",
    icon: <FaLinkedin className="h-4 w-4" />,
  },
  {
    value: "youtube",
    label: "YouTube",
    icon: <FaYoutube className="h-4 w-4" />,
  },
  {
    value: "dribbble",
    label: "Dribbble",
    icon: <FaDribbble className="h-4 w-4" />,
  },
];
