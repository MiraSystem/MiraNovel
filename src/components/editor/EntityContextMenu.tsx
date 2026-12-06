import React from "react";
import { User, MapPin, BookOpen, Copy, Scissors } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ContextMenu } from "../ui/ContextMenu";

export type EntityMenuItemKind = "character" | "location" | "entry" | "dictionary" | "copy" | "cut";

export interface EntityMenuItem {
  id: string;
  label: string;
  kind: EntityMenuItemKind;
  onSelect: () => void | Promise<void>;
  separatorBefore?: boolean;
}

interface EntityContextMenuProps {
  isOpen: boolean;
  x: number;
  y: number;
  items: EntityMenuItem[];
  onClose: () => void;
}

const KIND_ICONS: Record<
  EntityMenuItemKind,
  { icon: LucideIcon; iconClassName: string }
> = {
  character: { icon: User, iconClassName: "text-violet-500" },
  location: { icon: MapPin, iconClassName: "text-emerald-500" },
  entry: { icon: BookOpen, iconClassName: "text-sky-500" },
  dictionary: { icon: BookOpen, iconClassName: "text-indigo-500" },
  cut: { icon: Scissors, iconClassName: "text-slate-400" },
  copy: { icon: Copy, iconClassName: "text-slate-400" },
};

export const EntityContextMenu: React.FC<EntityContextMenuProps> = (props) => {
  const items = props.items.map((item) => {
    const { icon, iconClassName } = KIND_ICONS[item.kind];
    return {
      id: item.id,
      label: item.label,
      icon,
      iconClassName,
      separatorBefore: item.separatorBefore,
      onSelect: item.onSelect,
    };
  });

  return <ContextMenu {...props} items={items} />;
};
