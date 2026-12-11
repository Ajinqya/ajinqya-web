import * as React from "react";
import { cn } from "@/lib/utils";

export const iconNames = ["arrow-right", "check", "code", "copy", "download", "monitor", "moon", "swatches", "close", "plus", "reset", "bookmark", "settings", "phone", "sun", "tablet"] as const;
export type IconName = (typeof iconNames)[number];
type IconProps = React.ComponentPropsWithoutRef<"span"> & { size?: "sm" | "md" | "lg"; label?: string };

export function Icon({ name, size = "md", label, className, style, ...props }: IconProps & { name: IconName }) {
  return <span {...props} className={cn("wb-icon", className)} data-size={size}
    aria-hidden={label ? undefined : true} aria-label={label} role={label ? "img" : undefined}
    style={{ ...style, maskImage: `url(/icons/tweak/${name}.svg)`, WebkitMaskImage: `url(/icons/tweak/${name}.svg)` }} />;
}

function namedIcon(name: IconName) {
  return function NamedIcon(props: IconProps) { return <Icon {...props} name={name} />; };
}

export const ArrowRight = namedIcon("arrow-right");
export const CheckIcon = namedIcon("check");
export const Code2Icon = namedIcon("code");
export const CopyIcon = namedIcon("copy");
export const DownloadIcon = namedIcon("download");
export const MonitorIcon = namedIcon("monitor");
export const MoonIcon = namedIcon("moon");
export const PaletteIcon = namedIcon("swatches");
export const PanelLeftCloseIcon = namedIcon("close");
export const PanelRightCloseIcon = namedIcon("close");
export const PlusIcon = namedIcon("plus");
export const RotateCcwIcon = namedIcon("reset");
export const SaveIcon = namedIcon("bookmark");
export const Settings2Icon = namedIcon("settings");
export const SmartphoneIcon = namedIcon("phone");
export const SunIcon = namedIcon("sun");
export const TabletIcon = namedIcon("tablet");
