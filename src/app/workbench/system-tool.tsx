import { useState } from "react";
import { Button } from "./button";
import { Input } from "./input";
import { Menu } from "./menu";
import { Icon } from "@/components/ui/icon";
import { Decisions, Problems } from "./foundation-editor";
import { WorkbenchIcon, workbenchIcons } from "@/components/ui/workbench-icon";
import { typeVariables } from "@/lib/workbench-foundations";
import { builtins, type SavedTheme } from "@/lib/appearance";
import { AppearanceControls, ThemeList, type Theme } from "./appearance";
import s from "./workspace.module.css";

function download(theme: Theme, item: SavedTheme, format: "css" | "json") {
  const css = Object.entries({
    ...theme.colors(item),
    ...typeVariables(theme.applied),
  })
    .map(([role, value]) => "  " + role + ": " + value + ";")
    .join("\n");
  const data =
    format === "json"
      ? JSON.stringify({ ...item, foundations: theme.applied }, null, 2)
      : ":root {\n" + css + "\n}";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type: "text/plain" }));
  a.download = item.name + "." + format;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const sections = [
  "Themes",
  "Typography",
  "Semantics",
  "Components",
  "Icons",
] as const;
export default function SystemTool({ theme }: { theme: Theme }) {
  const [tab, setTab] = useState<(typeof sections)[number]>("Themes");
  if (theme.preview) return <Themes theme={theme} />;
  return (
    <div className={s.system}>
      <div
        className={s.sections}
        role="group"
        aria-label="Design system sections"
      >
        {sections.map((name) => (
          <button
            key={name}
            aria-pressed={name === tab}
            onClick={() => setTab(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {tab === "Typography" || tab === "Semantics" || tab === "Components" ? (
        <Decisions theme={theme} section={tab} />
      ) : tab === "Icons" ? (
        <>
          <h1>Workbench icons</h1>
          <p className={s.caption}>18 px grid · 1 px stroke</p>
          <div className={s.icons}>
            {workbenchIcons.map((name) => (
              <div key={name}>
                <WorkbenchIcon name={name} />
                {name}
              </div>
            ))}
          </div>
        </>
      ) : (
        <Themes theme={theme} />
      )}
    </div>
  );
}

function Themes({ theme }: { theme: Theme }) {
  const { preview, inspect, active, themes, save } = theme;
  if (!preview)
    return (
      <>
        <div className={s.systemBar}>
          <h1>Themes</h1>
          <Button
            leading={<Icon name="plus" />}
            disabled={theme.dirty}
            variant="solid"
            onClick={() => inspect({ id: "", name: "", value: active.value })}
          >
            New theme
          </Button>
        </div>
        {theme.dirty ? (
          <div className={s.systemBar}>
            <small>Unapplied foundation changes</small>
            <Button onClick={() => theme.stage(null)}>Discard</Button>
            <Button
              variant="solid"
              disabled={!!theme.issues.length}
              onClick={theme.apply}
            >
              Apply
            </Button>
          </div>
        ) : (
          <ThemeList
            theme={theme}
            edit={inspect}
            actions={(item) => (
              <Menu
                label={item.name + " actions"}
                changes={theme.components}
                style={theme.style}
                actions={[
                  {
                    label: "Make a copy",
                    icon: "copy",
                    run: () =>
                      inspect({
                        ...item,
                        id: "",
                        name: item.name.slice(0, 43) + " copy",
                      }),
                  },
                  {
                    label: "Export JSON",
                    icon: "code",
                    separate: true,
                    run: () => download(theme, item, "json"),
                  },
                  {
                    label: "Export CSS",
                    icon: "download",
                    run: () => download(theme, item, "css"),
                  },
                ]}
              />
            )}
          />
        )}
      </>
    );

  const original = themes.find((t) => t.id === preview.id);
  const fixed = builtins.some((t) => t.id === preview.id);
  const name = preview.name.trim();
  const duplicate = themes.some(
    (t) => t.id !== preview.id && t.name.toLowerCase() === name.toLowerCase(),
  );
  function create() {
    if (!preview || !name || duplicate) return;
    save({
      active: active.id,
      themes: [...themes, { ...preview, id: crypto.randomUUID(), name }],
    });
  }
  return (
    <div className={s.system}>
      <div className={s.systemBar}>
        <h1>{!original ? "New theme" : fixed ? "Preset" : "Edit theme"}</h1>
        <Button onClick={() => inspect(null)}>Cancel</Button>
        {fixed ? (
          <Button
            variant="solid"
            onClick={() =>
              inspect({ ...preview, id: "", name: preview.name + " copy" })
            }
          >
            Make a copy
          </Button>
        ) : (
          <Button
            variant="solid"
            disabled={!name || duplicate || !!theme.themeIssues.length}
            onClick={() =>
              original
                ? save({
                    active: active.id,
                    themes: themes.map((t) =>
                      t.id === preview.id ? { ...preview, name } : t,
                    ),
                  })
                : create()
            }
          >
            {original ? "Save changes" : "Save theme"}
          </Button>
        )}
      </div>
      {theme.error && <p role="alert">{theme.error}</p>}
      <label className={s.setting}>
        Name
        <Input
          changes={theme.components}
          readOnly={fixed}
          maxLength={48}
          placeholder="Theme name"
          value={preview.name}
          onChange={(e) => inspect({ ...preview, name: e.target.value })}
        />
      </label>
      {duplicate && <p role="alert">That name is already in use.</p>}
      <AppearanceControls theme={theme} />
      <Problems items={theme.themeIssues} />
      <label className={s.setting}>
        Rationale
        <textarea
          className={s.name}
          maxLength={1100}
          placeholder="Optional"
          value={preview.rationale ?? ""}
          onChange={(e) => inspect({ ...preview, rationale: e.target.value })}
        />
      </label>
      <div className={s.systemBar}>
        <Button
          variant="outline"
          leading={<Icon name="download" />}
          onClick={() => download(theme, preview, "json")}
        >
          Export JSON
        </Button>
        <Button
          variant="outline"
          leading={<Icon name="download" />}
          onClick={() => download(theme, preview, "css")}
        >
          Export CSS
        </Button>
        {original && !fixed && (
          <Button
            onClick={() => {
              if (confirm("Delete " + original.name + "?"))
                save({
                  active:
                    active.id === original.id ? builtins[0].id : active.id,
                  themes: themes.filter((t) => t.id !== original.id),
                });
            }}
          >
            Delete theme
          </Button>
        )}
      </div>
    </div>
  );
}
