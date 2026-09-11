import { Link } from "react-router-dom";
import Logo from "../assets/logo-solid-small.svg?react";

type Props = {
  className?: string;
  onClick?: () => void;
};

export default function Brand({
  className = "flex items-center gap-2 cursor-pointer",
  onClick,
}: Props) {
  return (
    <Link to="/" className={className} onClick={onClick}>
      <Logo className="w-10 h-10 object-contain" />
      <p className="font-display font-extrabold text-xl tracking-tight flex flex-col">
        Che, <span className="-mt-2">Gusán!</span>
      </p>
    </Link>
  );
}
