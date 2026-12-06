import {
  ChartColumn,
  ClipboardList,
  History,
  LayoutGrid,
  LifeBuoy,
  Package,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

export type NavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export type NavGroup = {
  title: string;
  links: NavLink[];
};

export const navigation: NavGroup[] = [
  {
    title: "Operación",
    links: [
      { href: "/panel", label: "Panel general", icon: LayoutGrid },
      { href: "/atenciones", label: "Atenciones", icon: ClipboardList },
      { href: "/insumos", label: "Insumos", icon: Package },
      { href: "/historial", label: "Historial", icon: History },
      { href: "/reportes", label: "Reportes", icon: ChartColumn },
    ],
  },
  {
    title: "Gestión",
    links: [
      { href: "/stock", label: "Stock de insumos", icon: Warehouse },
      { href: "/mesa-de-ayuda", label: "Mesa de ayuda", icon: LifeBuoy },
      { href: "/usuarios", label: "Usuarios y permisos", icon: Users },
    ],
  },
];
