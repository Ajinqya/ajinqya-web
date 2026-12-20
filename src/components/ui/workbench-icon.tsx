import { sidebarIcons } from "@/lib/icon-drawings";
import { Icon } from "./icon";

export function WorkbenchIcon({ name }: { name: keyof typeof sidebarIcons }) {
  return <Icon name={name} size={18} />;
}
