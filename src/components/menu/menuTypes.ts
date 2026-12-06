import { LucideIcon } from "lucide-react";
import { ViewMode } from "../../types/viewMode";

export interface MenuShortcut {
  key: string;
  ctrlOrCmd?: boolean;
  shift?: boolean;
  alt?: boolean;
}

export type MenuItemRole = "menuitem" | "menuitemcheckbox" | "menuitemradio";

export interface MenuItem {
  id: string;
  labelKey?: string;
  label?: string;
  icon?: LucideIcon;
  shortcut?: MenuShortcut;
  disabled?: boolean;
  hidden?: boolean;
  checked?: boolean;
  role?: MenuItemRole;
  ariaLabel?: string;
  action?: () => void;
  items?: MenuItem[];
  dividerAfter?: boolean;
  badge?: string;
}

export interface MenuSection {
  id: string;
  labelKey: string;
  icon?: LucideIcon;
  items: MenuItem[];
}

export interface MenuState {
  hasProject: boolean;
  hasActiveDoc: boolean;
  isSaving?: boolean;
  currentViewMode?: ViewMode;
  isCompositionMode?: boolean;
  isTypewriterMode?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
}

export interface MenuActions {
  onNewProject?: () => void;
  onOpenProject?: () => void;
  onImportScrivener?: () => void;
  onNewText?: () => void;
  onNewFolder?: () => void;
  onSave?: () => void;
  onCompile?: () => void;
  onSnapshot?: () => void;
  onPrint?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onCut?: () => void;
  onCopy?: () => void;
  onPaste?: () => void;
  onSearch?: () => void;
  onCommandCenter?: () => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onToggleComposition?: () => void;
  onToggleTypewriter?: () => void;
  onStats?: () => void;
  onRoyalty?: () => void;
  onCover?: () => void;
  onSettings?: () => void;
  onToggleThemeMode?: () => void;
  onThemeModal?: () => void;
  onHelp?: () => void;
  onAbout?: () => void;
  onExit?: () => void;
  onOpenTrash?: () => void;
  onShortcutsHelp?: () => void;
  onDictionaryManager?: () => void;
}
