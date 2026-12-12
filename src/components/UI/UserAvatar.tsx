import Image from "next/image";

interface UserAvatarProps {
  name?: string | null;
  imageUrl?: string | null;
  size?: "sm" | "md";
  className?: string;
}

const sizes = {
  sm: { box: "h-8 w-8 text-xs", px: "32px" },
  md: { box: "h-10 w-10 text-base", px: "40px" },
};

const UserAvatar = ({
  name,
  imageUrl,
  size = "sm",
  className = "",
}: UserAvatarProps) => {
  const s = sizes[size];
  const initial = name?.trim().charAt(0).toUpperCase() || "U";

  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-primary bg-primary font-bold text-primary-content ${s.box} ${className}`}
    >
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={name || "User"}
          fill
          sizes={s.px}
          className="object-cover"
        />
      ) : (
        <span aria-hidden="true">{initial}</span>
      )}
    </span>
  );
};

export default UserAvatar;