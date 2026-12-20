import { Workspace } from "./workspace";

export const metadata = {
  robots: { index: false, follow: false },
};

export default function Workbench() {
  return <Workspace />;
}
