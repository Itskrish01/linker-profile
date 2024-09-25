import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Input } from "~/components/ui/input";
import { Button } from "~/components/ui/button";
import { LinkIcon } from "lucide-react";

interface Platform {
  value: string;
  label: string;
  icon: React.ReactNode;
}

interface LinkCardProps {
  linkNumber: number;
  selectedPlatform: string;
  linkValue: string;
  platforms: Platform[];
  onRemove: () => void;
  onPlatformChange: (platform: string) => void;
  onLinkChange: (link: string) => void;
}

export default function LinkCard({
  linkNumber,
  selectedPlatform,
  linkValue,
  platforms,
  onRemove,
  onPlatformChange,
  onLinkChange,
}: LinkCardProps) {
  return (
    <Card className="w-full bg-[#FBFAFB] shadow-none rounded-xl border-none mb-3">
      <CardHeader className="flex flex-row items-center px-6 py-2 justify-between space-y-0 pb-2">
        <CardTitle className="text-lg font-semibold text-grey">
          = Link #{linkNumber}
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          className="text-grey font-light"
          onClick={onRemove}
        >
          Remove
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="space-y-1">
            <label
              htmlFor={`platform-${linkNumber}`}
              className="text-xs text-grey font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Platform
            </label>
            <Select value={selectedPlatform} onValueChange={onPlatformChange}>
              <SelectTrigger id={`platform-${linkNumber}`} className="w-full">
                <SelectValue placeholder="Select platform" />
              </SelectTrigger>
              <SelectContent>
                {platforms.map((platform) => (
                  <SelectItem key={platform.value} value={platform.value}>
                    <div className="flex items-center">
                      {platform.icon}
                      <span className="ml-2">{platform.label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label
              htmlFor={`link-${linkNumber}`}
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Link
            </label>
            <div className="relative">
              <LinkIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id={`link-${linkNumber}`}
                value={linkValue}
                onChange={(e) => onLinkChange(e.target.value)}
                placeholder="e.g. https://www.github.com/yourusername"
                className="pl-8"
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
