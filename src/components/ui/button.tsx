"use client";

import { Button as HeroButton } from "@heroui/react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "danger" | "ghost";

interface AppButtonProps {
  children: React.ReactNode;
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  className?: string;
  isDisabled?: boolean;
  isPending?: boolean;
  type?: "button" | "submit" | "reset";
  ariaLabel?: string;
  onPress?: () => void;
}

const variantClass: Record<Variant, string> = {
  primary: "bg-marigold text-ink hover:bg-marigold-dark font-semibold",
  secondary: "bg-white text-ink ring-1 ring-line hover:bg-paper font-medium",
  danger: "bg-rosewood text-white hover:bg-rosewood/90 font-semibold",
  ghost: "bg-transparent text-ink hover:bg-ink/5 font-medium",
};

/** The one button style used across the app (HeroUI Button, brand-styled). */
export function AppButton({
  children,
  variant = "primary",
  size = "md",
  className,
  isDisabled,
  isPending,
  type = "button",
  ariaLabel,
  onPress,
}: AppButtonProps) {
  return (
    <HeroButton
      type={type}
      variant={variant === "danger" ? "danger" : variant === "primary" ? "primary" : "outline"}
      size={size}
      isDisabled={isDisabled}
      isPending={isPending}
      aria-label={ariaLabel}
      onPress={onPress}
      className={cn("rounded-xl", variantClass[variant], className)}
    >
      {children}
    </HeroButton>
  );
}
