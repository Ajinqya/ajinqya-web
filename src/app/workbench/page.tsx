import Link from "next/link";
import { Workspace } from "./workspace";
import styles from "./workspace.module.css";

export const metadata = { title: "Workbench", robots: { index: false, follow: false } };

export default function Workbench() {
  return <main className={styles.shell}>
    <div className={styles.desk}>
      <header><h1>Workbench</h1><Link href="/">ajinqya.com</Link></header>
      <Workspace />
    </div>
  </main>;
}
