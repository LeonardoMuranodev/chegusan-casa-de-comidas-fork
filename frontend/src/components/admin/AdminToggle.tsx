import { InputToggle } from "../ui/InputToggle";

interface AdminToggleProps {
  checked: boolean;
  onChange: () => void;
  label?: string;
  disabled?: boolean;
}

export default function AdminToggle(props: AdminToggleProps) {
  return <InputToggle {...props} />;
}
