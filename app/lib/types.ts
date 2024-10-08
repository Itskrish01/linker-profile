export type NavItem = {
  name: string;
  href: string;
};

export type PricingTier = {
  name: string;
  id: string;
  price: string;
  description: string;
  features: string[];
  isPopular?: boolean;
};

export type FooterSection = {
  title: string;
  links: { name: string; href: string }[];
};
