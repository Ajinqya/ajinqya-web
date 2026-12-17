import { useState } from "react";
import Color from "colorjs.io";
import { colorValue } from "@/lib/brand";
import {
  bindings,
  primitiveChoices,
  alphaStops,
  usages,
  sidebarChecks,
  composerChecks,
  contrastChecks,
  buttonChecks,
  tabChecks,
  lineTabChecks,
  componentTabs,
  selectChecks,
  inputChecks,
  tooltipChecks,
  sliderChecks,
  menuChecks,
  defaultCurve,
  families,
  typography,
  weights,
  leading,
  minTextSize,
  modes,
  primitives,
  steps,
  scale,
  roleFor,
  roleIds,
  type Step,
  type Weight,
  type Leading,
  type TypeEdits,
} from "@/lib/workbench-foundations";
import type { Theme } from "./appearance";
import { Button } from "./button";
import { LineTabsEditor, TabsEditor } from "./tabs-design";
import { SelectEditor } from "./select-design";
import { InputEditor } from "./input-design";
import { MenuEditor } from "./menu-design";
import { Slider } from "./controls";
import { SliderEditor, TooltipEditor } from "./controls-design";
import { SelectSettings, SingleSelect } from "./select";
import { ButtonEditor } from "./button-design";
import { SidebarEditor } from "./sidebar-design";
import { ComposerEditor } from "./composer-design";
import { ComponentTabs, Tabs } from "./tabs";
import s from "./workspace.module.css";

export function Problems({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <details className={s.problems}>
      <summary>
        {items.length} failed {items.length === 1 ? "check" : "checks"} ·{" "}
        {items[0]}
      </summary>
      {items.slice(1).map((item, i) => (
        <p key={i}>{item}</p>
      ))}
    </details>
  );
}

export function Decisions({
  theme,
  section,
}: {
  theme: Theme;
  section: "Typography" | "Semantics" | "Components";
}) {
  const { changes, stage, issues, apply, dirty } = theme;
  const typography = section === "Typography";
  const components = section === "Components";
  const [component, setComponent] =
    useState<(typeof componentTabs)[number]>("Button");
  const [tabStyle, setTabStyle] = useState<"Segmented" | "Line">("Segmented");
  const line = component === "Tabs" && tabStyle === "Line";
  function reset() {
    if (components && component === "Menu")
      return stage({ ...changes, menu: undefined });
    if (components && component === "Tooltip")
      return stage({ ...changes, tooltip: undefined });
    if (components && component === "Slider")
      return stage({ ...changes, slider: undefined });
    if (components && component === "Input")
      return stage({ ...changes, input: undefined });
    if (components && line) return stage({ ...changes, lineTabs: undefined });
    if (components && component === "Select")
      return stage({ ...changes, select: undefined });
    if (components && component === "Tabs")
      return stage({ ...changes, tabs: undefined });
    if (components && component === "Button")
      return stage({ ...changes, button: undefined });
    if (components && component === "Composer")
      return stage({
        ...changes,
        composer: undefined,
        composerText: undefined,
      });
    if (components)
      return stage({ ...changes, sidebar: undefined, sidebarText: undefined });
    if (typography)
      stage({
        ...changes,
        type: undefined,
        typography: undefined,
        family: undefined,
      });
    else
      stage({ ...changes, roles: undefined, raw: undefined, curve: undefined });
  }
  return (
    <SelectSettings.Provider value={theme.components}>
      <div className={s.systemBar}>
        <h1>{section}</h1>
        <Button size="sm" onClick={reset}>
          Reset{" "}
          {components
            ? line
              ? "line tabs"
              : component.toLowerCase()
            : typography
              ? "type"
              : "colors"}
        </Button>
      </div>
      {components ? (
        <ComponentTabs
          label="Component"
          edits={theme.components.lineTabs}
          value={component}
          change={setComponent}
        >
          {component === "Button" ? (
            <ButtonEditor theme={theme} />
          ) : component === "Tabs" ? (
            <>
              <div className={s.buttonOptions}>
                <Tabs
                  label="Tab style"
                  options={["Segmented", "Line"] as const}
                  value={tabStyle}
                  change={setTabStyle}
                />
              </div>
              {line ? (
                <LineTabsEditor theme={theme} />
              ) : (
                <TabsEditor theme={theme} />
              )}
            </>
          ) : component === "Select" ? (
            <SelectEditor theme={theme} />
          ) : component === "Input" ? (
            <InputEditor theme={theme} />
          ) : component === "Tooltip" ? (
            <TooltipEditor theme={theme} />
          ) : component === "Slider" ? (
            <SliderEditor theme={theme} />
          ) : component === "Menu" ? (
            <MenuEditor theme={theme} />
          ) : component === "Sidebar" ? (
            <SidebarEditor theme={theme} />
          ) : (
            <ComposerEditor theme={theme} />
          )}
        </ComponentTabs>
      ) : typography ? (
        <Typography theme={theme} />
      ) : (
        <Semantics theme={theme} />
      )}
      <div className={s.apply}>
        {theme.error && <p role="alert">{theme.error}</p>}
        <Problems items={issues} />
        <div className={s.systemBar}>
          <small role="status">
            {issues.length ? "Preview blocked" : dirty ? "Preview" : "Applied"}{" "}
            · {theme.themes.length} themes × 2 modes
          </small>
          <Button disabled={!dirty} onClick={() => stage(null)}>
            Discard
          </Button>
          <Button
            variant="solid"
            disabled={!dirty || !!issues.length}
            onClick={apply}
          >
            Apply
          </Button>
        </div>
      </div>
    </SelectSettings.Provider>
  );
}

const weightIds = Object.keys(weights) as Weight[];
const lineIds = Object.keys(leading) as Leading[];

function Typography({ theme }: { theme: Theme }) {
  const { changes, stage } = theme;
  const [current, setCurrent] = useState<Step | null>("md");
  const [tab, setTab] = useState("Scale");
  const edits = changes.typography;
  const type = typography(edits);
  const preview = current ?? "md";
  const sample = {
    fontSize: type.size(preview),
    fontWeight: type.weights.regular,
    lineHeight: type.leading[type.line(preview)],
  };
  const update = (patch: TypeEdits) =>
    stage({ ...changes, typography: { ...edits, ...patch } });
  return (
    <>
      <div className={s.setting}>
        <Tabs
          label="Typography controls"
          options={["Scale", "Weight", "Line height"]}
          value={tab}
          change={setTab}
        />
        <SingleSelect
          label="Typeface"
          value={changes.family ?? "Overused Grotesk"}
          options={Object.keys(families) as (keyof typeof families)[]}
          change={(family) => stage({ ...changes, family })}
        />
      </div>
      {changes.type && Object.keys(changes.type).length > 0 && (
        <div className={s.setting}>
          <small>
            Previous overrides: {Object.keys(changes.type).join(", ")}
          </small>
          <Button
            size="sm"
            onClick={() => stage({ ...changes, type: undefined })}
          >
            Use shared scale
          </Button>
        </div>
      )}
      {tab === "Scale" &&
        steps.map((id, index) => {
          const size = type.size(id);
          const line = type.line(id);
          const open = current === id;
          const reset = () => {
            const sizes = { ...edits?.sizes },
              lines = { ...edits?.line };
            delete sizes[id];
            delete lines[id];
            update({ sizes, line: lines });
          };
          return (
            <div className={s.typeRow} key={id}>
              <button
                aria-label={"text-" + id}
                aria-expanded={open}
                onClick={() => setCurrent(open ? null : id)}
              >
                <code>text-{id}</code>
                <span
                  style={{
                    fontFamily: families[changes.family ?? "Overused Grotesk"],
                    fontSize: size,
                    fontWeight: type.weights.regular,
                    lineHeight: type.leading[line],
                  }}
                >
                  {scale[id][2]}
                </span>
                <code>
                  {size}px / {type.leading[line]}
                </code>
              </button>
              {open && (
                <div>
                  <label className={s.slider}>
                    Size
                    <Slider
                      aria-label={"text-" + id + " size"}
                      min={minTextSize(id)}
                      max={index < 4 ? 20 : 48}
                      step={0.5}
                      value={size}
                      onChange={(e) =>
                        update({
                          sizes: {
                            ...edits?.sizes,
                            [id]: e.target.valueAsNumber,
                          },
                        })
                      }
                    />
                    <output>{size}px</output>
                  </label>
                  <div className={s.defaults}>
                    <div>
                      Line height
                      <SingleSelect
                        label={"text-" + id + " line height"}
                        value={line}
                        options={lineIds}
                        format={(key) => key + " · " + type.leading[key]}
                        change={(key) =>
                          update({
                            line: {
                              ...edits?.line,
                              [id]: key,
                            },
                          })
                        }
                      />
                    </div>
                    <Button
                      size="sm"
                      disabled={size === scale[id][0] && line === scale[id][1]}
                      onClick={reset}
                    >
                      Reset step
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      {tab !== "Scale" && (
        <div className={s.setting}>
          Preview size
          <SingleSelect
            label="Preview size"
            value={preview}
            options={steps}
            format={(id) => "text-" + id + " · " + type.size(id) + "px"}
            change={setCurrent}
          />
        </div>
      )}
      {tab === "Weight" &&
        weightIds.map((id) => (
          <label className={s.variant} key={id}>
            <code>weight-{id}</code>
            <span style={{ ...sample, fontWeight: type.weights[id] }}>
              {scale[preview][2]}
            </span>
            <Slider
              aria-label={"weight-" + id}
              min={300}
              max={900}
              step={10}
              value={type.weights[id]}
              onChange={(e) =>
                update({
                  weights: { ...edits?.weights, [id]: e.target.valueAsNumber },
                })
              }
            />
            <output>{type.weights[id]}</output>
          </label>
        ))}
      {tab === "Line height" &&
        lineIds.map((id) => (
          <label className={s.variant} key={id}>
            <code>leading-{id}</code>
            <span style={{ ...sample, lineHeight: type.leading[id] }}>
              Notes on type,
              <br />
              space and rhythm.
            </span>
            <Slider
              aria-label={"leading-" + id}
              min={1}
              max={2}
              step={0.05}
              value={type.leading[id]}
              onChange={(e) =>
                update({
                  leading: { ...edits?.leading, [id]: e.target.valueAsNumber },
                })
              }
            />
            <output>{type.leading[id]}</output>
          </label>
        ))}
    </>
  );
}

function hex(value: string) {
  return new Color(value)
    .to("srgb")
    .toString({ format: "hex", collapse: false });
}

function Raw({ theme }: { theme: Theme }) {
  const { pair, changes, stage } = theme;
  const [id, select] = useState("");
  return (
    <>
      {["grey", "brand", "tint", "contrast", "black", "white"].map((family) => {
        const alpha = family === "black" || family === "white";
        return (
          <section className={s.wall} key={family}>
            <h2>
              {family === "grey" ? "Neutral" : family}
              {alpha ? " · opacity" : ""}
            </h2>
            <div className={s.palette}>
              {(alpha ? alphaStops : primitives)
                .filter((p) => p.startsWith(family + "-"))
                .map((name) => (
                  <button
                    key={name}
                    title={name}
                    aria-label={name}
                    aria-pressed={id === name}
                    onClick={() => select(id === name ? "" : name)}
                  >
                    <i
                      style={{
                        backgroundColor: alpha ? "#888" : pair.palette[name],
                      }}
                    >
                      {alpha && (
                        <span style={{ background: pair.palette[name] }} />
                      )}
                    </i>
                    {name.split("-")[1]}
                    {alpha ? "%" : ""}
                    {changes.raw?.[name] ? "*" : ""}
                  </button>
                ))}
            </div>
            {family === "grey" && (
              <label className={s.slider}>
                Ramp contrast
                <Slider
                  aria-label="Ramp contrast"
                  min={-40}
                  max={40}
                  value={changes.curve ?? defaultCurve}
                  onChange={(e) =>
                    stage({ ...changes, curve: e.target.valueAsNumber })
                  }
                />
                <output>{changes.curve ?? defaultCurve}</output>
              </label>
            )}
            {id.startsWith(family + "-") && (
              <StopEditor id={id} theme={theme} />
            )}
          </section>
        );
      })}
    </>
  );
}

function StopEditor({ theme, id }: { theme: Theme; id: string }) {
  const { pair, changes, stage } = theme;
  const value = pair.palette[id];
  const coords = new Color(value).to("oklch").coords.map((n) => n || 0);
  function edit(input?: string) {
    const raw = { ...changes.raw };
    if (input) raw[id] = hex(input);
    else delete raw[id];
    stage({ ...changes, raw });
  }
  return (
    <>
      {alphaStops.includes(id) ? (
        <div className={s.setting}>
          <code>{id}</code>
          <code>{value}</code>
        </div>
      ) : (
        <>
          <div className={s.setting}>
            <code>{id}</code>
            <label className={s.raw}>
              <input
                aria-label="Raw color"
                type="color"
                value={hex(value)}
                onChange={(e) => edit(e.target.value)}
              />
              {hex(value)}
            </label>
            <Button
              size="sm"
              disabled={!changes.raw?.[id]}
              onClick={() => edit()}
            >
              Reset stop
            </Button>
          </div>
          {["Lightness", "Chroma", "Hue"].map((label, i) => (
            <label key={label} className={s.slider}>
              {label}
              <Slider
                aria-label={label}
                hue={i === 2}
                min={0}
                max={[1, 0.4, 360][i]}
                step={i === 2 ? 1 : 0.001}
                value={coords[i]}
                onChange={(e) => {
                  const next = [...coords];
                  next[i] = e.target.valueAsNumber;
                  edit(colorValue(next[0], next[1], next[2]));
                }}
              />
              <output>{coords[i].toFixed(i === 2 ? 0 : 3)}</output>
            </label>
          ))}
          <p className={s.caption}>
            {changes.raw?.[id] ? "Fixed across themes" : "Generated by theme"}
          </p>
        </>
      )}
      {roleIds.map((role) => {
        const pair = changes.roles?.[role] ?? bindings[role];
        const used = modes.filter((_, i) => pair[i] === id);
        return used.length ? (
          <div key={role} className={s.setting}>
            <code>{role}</code>
            <small>{used.join(", ")}</small>
          </div>
        ) : null;
      })}
    </>
  );
}

function Semantics({ theme }: { theme: Theme }) {
  const [tab, select] = useState("Roles");
  const { changes, stage, pair } = theme;
  const scores = modes.map((mode) => [
    ...contrastChecks(pair[mode]).map((c) => ({
      ...c,
      role: roleFor(c.ink, changes),
    })),
    ...buttonChecks(pair[mode], changes),
    ...tabChecks(pair[mode], changes).filter((c) => c.min >= 3),
    ...lineTabChecks(pair[mode], changes),
    ...selectChecks(pair[mode], changes),
    ...inputChecks(pair[mode], changes),
    ...tooltipChecks(pair[mode], changes),
    ...sliderChecks(pair[mode], changes),
    ...menuChecks(pair[mode], changes),
    ...sidebarChecks(pair[mode], changes).filter((c) => c.min >= 3),
    ...composerChecks(pair[mode], changes).filter((c) => c.min >= 3),
  ]);
  return (
    <>
      <div className={s.setting}>
        <Tabs
          label="Color controls"
          options={["Primitives", "Roles"]}
          value={tab}
          change={select}
        />
        <small>{theme.active.name} · Light / Dark</small>
      </div>
      {tab === "Primitives" ? (
        <Raw theme={theme} />
      ) : (
        roleIds.map((role) => {
          const refs = changes.roles?.[role] ?? bindings[role];
          const consumers = usages(role, changes);
          return (
            <div className={s.mapping} key={role}>
              <div>
                <code>{role}</code>
                <small>{consumers.join(", ") || "Unused"}</small>
              </div>
              {modes.map((mode, i) => (
                <div key={mode} className={s.modeChoice}>
                  <small>
                    {mode}
                    {scores[i].some((check) => check.role === role) && (
                      <span title="Lowest contrast across uses">
                        {" "}
                        ·{" "}
                        {Math.min(
                          ...scores[i]
                            .filter((check) => check.role === role)
                            .map((check) => check.score),
                        ).toFixed(2)}
                        :1
                      </span>
                    )}
                  </small>
                  <span style={{ background: pair.palette[refs[i]] }} />
                  <SingleSelect
                    value={refs[i]}
                    label={role + " " + mode}
                    options={primitiveChoices(role)}
                    change={(value) => {
                      const next: [string, string] = [...refs];
                      next[i] = value;
                      stage({
                        ...changes,
                        roles: { ...changes.roles, [role]: next },
                      });
                    }}
                  />
                </div>
              ))}
            </div>
          );
        })
      )}
    </>
  );
}
