import { Link } from "react-router-dom";
import Logo from "../assets/logo-solid-small.svg?react";

type Props = {
  className?: string;
  onClick?: () => void;
  to?: string;
};

export default function Brand({
  className = "flex items-center gap-2 cursor-pointer",
  onClick,
  to = "/",
}: Props) {
  return (
    <Link to={to} className={className} onClick={onClick} translate="no">
      <Logo className="w-10 h-10 object-contain" />
      <p className="font-display font-extrabold text-xl tracking-tight flex flex-col">
        Che, <span className="-mt-2">Gusán!</span>
      </p>
    </Link>
  );
}
