import React from "react";
import SocialLink from "./social-link";
import { Link } from "@prisma/client";

interface MobileMockProps {
  firstName?: string;
  lastName?: string;
  email?: string;
  imageUrl?: string;
  links?: Link[];
}

const MobileMock: React.FC<MobileMockProps> = ({
  firstName = "",
  lastName = "",
  email = "",
  imageUrl,
  links = [],
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="relative"
      width="308"
      height="632"
      fill="none"
      viewBox="0 0 308 632"
    >
      <path
        stroke="#737373"
        d="M1 54.5C1 24.953 24.953 1 54.5 1h199C283.047 1 307 24.953 307 54.5v523c0 29.547-23.953 53.5-53.5 53.5h-199C24.953 631 1 607.047 1 577.5v-523Z"
      />
      <path
        fill="#fff"
        stroke="#737373"
        d="M12 55.5C12 30.923 31.923 11 56.5 11h24C86.851 11 92 16.149 92 22.5c0 8.008 6.492 14.5 14.5 14.5h95c8.008 0 14.5-6.492 14.5-14.5 0-6.351 5.149-11.5 11.5-11.5h24c24.577 0 44.5 19.923 44.5 44.5v521c0 24.577-19.923 44.5-44.5 44.5h-195C31.923 621 12 601.077 12 576.5v-521Z"
      />
      <defs>
        <clipPath id="avatar-clip">
          <circle cx="153.5" cy="112" r="46" />
        </clipPath>
      </defs>
      {imageUrl ? (
        <>
          <circle cx="153.5" cy="112" r="48" fill="#7C3AED" />
          <image
            href={imageUrl}
            x="105.5"
            y="64"
            width="96"
            height="96"
            clipPath="url(#avatar-clip)"
          />
        </>
      ) : (
        <circle cx="153.5" cy="112" r="48" fill="#EEE" />
      )}
      {firstName !== "" || lastName !== "" ? (
        <text
          x="153.5"
          y="195"
          textAnchor="middle"
          className="text-dark text-lg font-bold"
          fill="#333333"
          fontSize="16"
        >
          {`${firstName} ${lastName}`.trim()}
        </text>
      ) : (
        <rect width="160" height="16" x="73.5" y="185" fill="#EEE" rx="8" />
      )}
      {email !== "" ? (
        <text
          x="153.5"
          y="220"
          textAnchor="middle"
          className="text-grey text-sm"
          fill="#333333"
          fontSize="16"
        >
          {`${email}`.trim()}
        </text>
      ) : (
        <rect width="72" height="8" x="117.5" y="214" fill="#EEE" rx="4" />
      )}
      <foreignObject x="35" y="278" width="237" height="300">
        <div className="space-y-4 overflow-y-auto h-72 no-scrollbar">
          {links.map((link, index) => (
            <SocialLink
              key={index}
              platform={link.provider}
              username={link.url.split("/").pop() || ""}
            />
          ))}
          {links.length <= 1 && (
            <>
              {" "}
              <div className="h-11 bg-gray-200 rounded-lg" />
              <div className="h-11 bg-gray-200 rounded-lg" />
              <div className="h-11 bg-gray-200 rounded-lg" />
              <div className="h-11 bg-gray-200 rounded-lg" />
              <div className="h-11 bg-gray-200 rounded-lg" />
            </>
          )}
        </div>
      </foreignObject>
    </svg>
  );
};

export default MobileMock;
