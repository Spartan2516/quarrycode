import { cn } from "@/lib/utils";

export function QuarryCodeMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("size-5", className)}
    >
      <path
        d="M16 2 L29 9 V23 L16 30 L3 23 V9 Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M16 2 V16 M16 16 L29 9 M16 16 L3 9 M16 16 V30"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeOpacity="0.5"
      />
    </svg>
  );
}

export function QuarryCodeLogo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
      <QuarryCodeMark className="text-primary" />
      <span className="text-foreground">QuarryCode</span>
    </span>
  );
}
