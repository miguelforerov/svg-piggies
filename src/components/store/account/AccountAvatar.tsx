import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface AccountAvatarProps {
  label: string;
  initials: string;
  size?: number;
}

export default function AccountAvatar({ label, initials, size }: AccountAvatarProps) {
  return (
    <Avatar
      className="size-12"
      aria-label={label}
      style={size === undefined ? undefined : { width: size, height: size }}
    >
      <AvatarFallback
        className="text-lg"
        style={size === undefined ? undefined : { fontSize: size * 0.450 }}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
