import { createContext, useContext, useState, type ReactNode } from "react";

interface AdminMenuContextType {
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;
}

const AdminMenuContext = createContext<AdminMenuContextType | undefined>(undefined);

export function AdminMenuProvider({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <AdminMenuContext.Provider value={{ menuOpen, setMenuOpen }}>
      {children}
    </AdminMenuContext.Provider>
  );
}

export function useAdminMenu() {
  const context = useContext(AdminMenuContext);
  if (context === undefined) {
    throw new Error("useAdminMenu must be used within an AdminMenuProvider");
  }
  return context;
}
