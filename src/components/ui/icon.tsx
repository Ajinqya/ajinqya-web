import type { SVGProps } from "react";
import { cn } from "@/lib/utils";
import { drawing, objectName, type IconName } from "@/lib/icon-drawings";

export { iconNames, type IconName } from "@/lib/icon-drawings";

type IconProps = Omit<SVGProps<SVGSVGElement>, "name" | "size"> & {
  size?: "sm" | "md" | "lg" | number;
  label?: string;
};

export function Icon({ name, size = "md", label, className, ...props }: IconProps & { name: IconName }) {
  const fixed = typeof size === "number";
  const pixels = fixed ? size : { sm: 16, md: 20, lg: 24 }[size];
  const { grid, path } = drawing(name, pixels);
  const object = objectName(name);
  // Keep the divider independently transformable without scaling the panel outline.
  const divider = object === "split-panel" ? path.lastIndexOf("M") : -1;
  return (
    <svg
      {...props}
      className={cn(!fixed && "wb-icon", className)}
      data-icon={object}
      data-size={size}
      width={pixels}
      height={pixels}
      viewBox={`0 0 ${grid} ${grid}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    >
      <path d={divider > 0 ? path.slice(0, divider) : path} vectorEffect="non-scaling-stroke" />
      {divider > 0 && <path data-divider="" d={path.slice(divider)} vectorEffect="non-scaling-stroke" />}
    </svg>
  );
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
