import { HugeiconsIcon, type HugeiconsProps } from "@hugeicons/react";
import {
  ArrowRight02Icon, AudioWave01Icon, Bookmark01Icon, Tick02Icon, ArrowLeft01Icon,
  ArrowRight01Icon, UnfoldMoreIcon, Cancel01Icon, CodeIcon, Copy01Icon,
  Download01Icon, ComputerIcon, Moon02Icon, PauseIcon, SmartPhone01Icon, PlayIcon,
  Add01Icon, GameController01Icon, RefreshIcon, SlidersHorizontalIcon, Sun03Icon, SwatchBookIcon, Tablet01Icon,
} from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";

const icons = {
  game: GameController01Icon,
  "arrow-right": ArrowRight02Icon, "audio-lines": AudioWave01Icon, bookmark: Bookmark01Icon,
  check: Tick02Icon, "chevron-left": ArrowLeft01Icon, "chevron-right": ArrowRight01Icon,
  "chevrons-up-down": UnfoldMoreIcon, close: Cancel01Icon, code: CodeIcon, copy: Copy01Icon,
  download: Download01Icon, monitor: ComputerIcon, moon: Moon02Icon, pause: PauseIcon,
  phone: SmartPhone01Icon, play: PlayIcon, plus: Add01Icon, reset: RefreshIcon,
  settings: SlidersHorizontalIcon, sun: Sun03Icon, swatches: SwatchBookIcon, tablet: Tablet01Icon,
};
export type IconName = keyof typeof icons;
export const iconNames = Object.keys(icons) as IconName[];
type IconProps = Omit<HugeiconsProps, "icon" | "size" | "name"> & { size?: "sm" | "md" | "lg"; label?: string };

export function Icon({ name, size = "md", label, className, ...props }: IconProps & { name: IconName }) {
  return <HugeiconsIcon icon={icons[name]} strokeWidth={1.75} {...props} className={cn("wb-icon", className)} data-size={size}
    aria-hidden={label ? undefined : true} aria-label={label} role={label ? "img" : undefined} />;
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
