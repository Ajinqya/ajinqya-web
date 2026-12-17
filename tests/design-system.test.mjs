import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
// Use the existing TypeScript compiler without adding a separate test runtime.
function loadSource(path, imports = {}) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
  const exports = {};
  new Function("require", "exports", compiled)((name) => imports[name] ?? require(name), exports);
  return exports;
}
const brand = loadSource("../src/lib/brand.ts");
const foundations = loadSource("../src/lib/color-foundations.ts", { "@/lib/brand": brand });
const appearance = loadSource("../src/lib/appearance.ts", { "./brand": brand, "./color-foundations": foundations });

const wb = loadSource("../src/lib/workbench-foundations.ts", { "./appearance": appearance, "./brand": brand, "./color-foundations": foundations });
const resolve = (changes, item = appearance.builtins[0]) => wb.resolveFoundation(item, ["#7565ea","#9484ec"],changes);

test("Workbench checks both modes and blocks broken consumer pairs", () => {
  for (const theme of appearance.themeLibrary(null,null,null).themes) assert.deepEqual(wb.failures(theme,resolve({},theme)),[]);
  const broken = resolve({roles:{"text-normal":["grey-925","grey-1000"]}});
  const problems = wb.failures(appearance.builtins[0],broken);
  assert.ok(problems.length && problems.every(p=>p.includes("dark")));
  assert.ok(wb.failures(appearance.builtins[0],resolve({roles:{"bg-neutral-strong":["grey-25","grey-975"]}})).length);
});

test("neutral emphasis is independent of the surface and interaction state", () => {
  const pair = resolve({});
  for (const [mode, stops] of [["light", [0, 25, 50, 100]], ["dark", [1000, 975, 950, 900]]]) {
    const colors = pair[mode];
    assert.equal(colors["--canvas"], colors["--background"]);
    assert.deepEqual(["", "-subtle", "-normal", "-strong"].map(s => colors["--bg-neutral" + s]), stops.map(n => pair.palette["grey-" + n]));
    assert.ok(!wb.roleIds.some(id => id.includes("interactive") || id.startsWith("bg-") && id.endsWith("-hover")));
    for (const fill of ["--selected", "--primary"]) {
      const check = wb.contrastChecks(colors).find(c => c.fill === fill && c.state === "hover");
      const over = foundations.compositeColor(colors[fill==="--primary" ? "--opposite-hover":"--overlay-hover"], colors[fill]);
      assert.equal(check.score, foundations.contrastRatio(colors[check.ink], over));
    }
  }
});

test("solid buttons and Send invert independently of the brand accent", () => {
  const neutral = resolve({});
  const accented = resolve({}, { ...appearance.builtins[0], value: { ...appearance.defaults, accent: "#4d24ee" } });
  for (const mode of wb.modes) {
    const colors = accented[mode];
    assert.notEqual(colors["--bg-brand-strong"], neutral[mode]["--bg-brand-strong"]);
    assert.equal(colors["--primary"], neutral[mode]["--primary"]);
    assert.equal(colors["--primary"], colors["--" + wb.composerRole("action", {})]);
    assert.equal(colors["--primary-foreground"], colors["--" + wb.composerRole("icon", {})]);
    const opposite = accented[mode === "dark" ? "light" : "dark"];
    assert.equal(colors["--bg-inverted"], opposite["--canvas"]);
    assert.equal(colors["--opposite-hover"], opposite["--overlay-hover"]);
    const checks = wb.buttonChecks(colors, {});
    assert.equal(checks.length, 16);
    assert.equal(checks.find(c=>c.name==="solid / disabled").role,"text-subtle");
    assert.ok(wb.primitiveChoices("bg-inverted").every(id=>id.startsWith("grey-")));
    assert.ok(checks.every(c => c.score >= 4.5));
    const pressed = foundations.compositeColor(opposite["--overlay-pressed"], colors["--bg-inverted"]);
    assert.equal(checks.find(c => c.name === "solid / pressed").score,
      foundations.contrastRatio(colors["--text-inverted"], pressed));
  }
});

test("button control sizes and label sizes are independent decisions", () => {
  assert.deepEqual(wb.controlSizes.map(id => {
    const { padding, gap, radius, icon, text } = wb.buttonDefaults[id];
    const height = wb.controlHeight({}, id);
    return [id, height, padding, gap, radius, icon, text.size, text.weight, text.line];
  }), [
    ["sm", 24, 8, 4, 0, 14, "xs", "medium", "tight"],
    ["md", 28, 8, 6, 0, 16, "sm", "medium", "tight"],
    ["lg", 32, 12, 8, 0, 20, "md", "medium", "tight"],
  ]);
  assert.deepEqual(wb.buttonMotion, { duration: 150, press: 99 });
  assert.equal(wb.buttonRole("border"), "border-subtle");
  const colors = resolve({}).dark;
  const ghost = wb.composerChecks(colors, {}).find(c => c.name === "ghost / pressed");
  const bg = foundations.compositeColor(colors["--overlay-pressed"], colors["--bg-neutral-normal"]);
  assert.equal(ghost.score, foundations.contrastRatio(colors["--text-normal"], bg));
});

test("button sizes, motion and semantic edits survive storage with guardrails", () => {
  const sizes = { md: { ...wb.buttonDefaults.md, padding: 10 } };
  const button = { sizes, motion: { duration: 120, press: 97 }, roles: { border: "border-normal" } };
  const read = value => wb.readChanges(JSON.stringify({ curve: 20, button: value }));
  assert.deepEqual(read(button), { curve: 20, button });
  assert.deepEqual(wb.controlSizeIssues({ button }), []);
  assert.ok(wb.usages("border-normal", {button}).includes("Button / Outline border"));
  for (const invalid of [{ roles: { soft:"grey-100" } }, { motion: { duration: -1, press: 110 } },
    { sizes: { md: { ...sizes.md, padding: 41 } } }])
    assert.deepEqual(read(invalid), { curve:20 });
  assert.ok(wb.controlSizeIssues({ heights: {md:32} }).length);
  const broken = resolve({roles: { "text-inverted": ["grey-1000", "grey-0"] }});
  assert.ok(wb.failures(appearance.builtins[0], broken).some(issue=>issue.includes("Button / solid")));
});

test("Button and tab heights share a scale, including both track insets", () => {
  const changes = { heights:{sm:25, md:29, lg:31}, tabs:{inset:2} };
  assert.deepEqual(wb.readChanges(JSON.stringify(changes)), changes);
  for (const input of [{}, changes]) {
    for (const size of wb.controlSizes) {
      const tab = wb.tabRecipe(input,size);
      assert.equal(tab.height + 2*tab.inset, wb.controlHeight(input,size));
    }
  }
  assert.deepEqual(wb.controlSizeIssues(changes), []);
  assert.ok(wb.controlSizeIssues({tabs:{sizes:{sm:{icon:24}}}}).length);
  for (const heights of [{lg:44},{xs:24},{md:28.5}])
    assert.deepEqual(wb.readChanges(JSON.stringify({heights,curve:20})),{curve:20});
});

test("Old per-component heights retire without losing local geometry", () => {
  const lg = {...wb.buttonDefaults.lg, padding:14};
  const saved = wb.readChanges(JSON.stringify({
    button:{sizes:{lg:{...lg,height:44}}},
    tabs:{height:28, gap:6, sizes:{sm:{height:24,icon:14},lg:{height:32,inset:4}}}
  }));
  assert.deepEqual(saved.button.sizes.lg,lg);
  assert.deepEqual(saved.tabs,{gap:6,sizes:{sm:{icon:14},lg:{inset:4}}});
  assert.deepEqual(wb.controlSizes.map(size => wb.controlHeight(saved,size)),[24,28,32]);
});

test("Select shares control heights and saves independent geometry and menu decisions", () => {
  const select = {
    size: "md", variant: "outline", sizes: {md: {...wb.buttonDefaults.md, radius: 5}},
    menu: {offset: 6, duration: 0}, icons: {Personal: null, Clueso: "monitor"},
    roles: {active: "text-strong"},
  };
  const other = {tabs: {gap: 3}, heights: {md: 29}};
  const read = patch => wb.readChanges(JSON.stringify({...other, select: {...select, ...patch}}));
  assert.deepEqual(read({}), {...other, select});
  assert.equal(wb.selectRecipe(read({})).height, 29);
  assert.equal(wb.selectRecipe(read({})).radius, 5);
  assert.equal(wb.selectRecipe(read({}), "sm").radius, wb.buttonDefaults.sm.radius);
  assert.equal(wb.selectRecipe(read({})).menu.duration, 0);
  assert.ok(wb.usages("text-strong", read({})).includes("Select / Selected label"));
  for (const invalid of [{variant:"solid"}, {size:"xl"}, {menu:{inset:99}}, {roles:{label:"bg-neutral"}},
    {sizes:{lg:null}}, {icons:{All:"home"}}, {sizes:{md:{...wb.buttonDefaults.md, gap:33}}}]) {
    assert.deepEqual(read(invalid), other);
  }
  const oversized = read({sizes:{sm:{...wb.buttonDefaults.sm, icon:24}}});
  assert.ok(wb.controlSizeIssues(oversized).some(issue => issue.includes("Select sm")));
});

test("Select uses the applied outline and separates trigger and option spacing", () => {
  const recipe = wb.selectRecipe({});
  assert.equal(recipe.variant, "outline");
  assert.equal(recipe.height, 32);
  assert.equal(recipe.menu.radius, 0);
  assert.equal(wb.selectRole("border", {}), "border-subtle");
  const read = triggerGap => wb.readChanges(JSON.stringify({select:{sizes:{lg:{...wb.buttonDefaults.lg, gap:6, triggerGap}}},curve:22}));
  assert.equal(wb.selectRecipe(read(undefined)).triggerGap, 6);
  assert.equal(wb.selectRecipe(read(0)).triggerGap, 0);
  assert.equal(wb.selectRecipe(read(20)).gap, 6);
  assert.deepEqual(read(33), {curve:22});
});

test("Input defaults match the applied square Workbench fields", () => {
  assert.equal(wb.inputRecipe({}).height,32);
  assert.equal(wb.inputRole("value",{}),"text-strong");
  assert.deepEqual(wb.controlSizes.map(size=>{
    const r=wb.inputGeometry(size);
    return [r.padding,r.icon,r.gap,r.radius,r.text.size,r.text.weight,r.text.line];
  }),[
    [6,12,6,0,"xs","regular","tight"],
    [8,14,8,0,"sm","regular","tight"],
    [8,16,8,0,"md","regular","tight"],
  ]);
});

test("Tooltip and Slider start from the applied square presets", () => {
  assert.deepEqual(wb.tooltipDefaults,{
    variant:"Inverted",text:{size:"xs",weight:"medium",line:"normal"},
    padding:8,vertical:5,radius:0,offset:8,delay:300,duration:120,
  });
  assert.deepEqual(wb.sliderDefaults,{track:2,thumb:14,radius:0,growth:0,duration:150});
  assert.deepEqual(wb.sliderPartIds.map(id=>wb.sliderRole(id,{})),["border-normal","text-strong","text-strong"]);
});

test("Menu starts with the reviewed Workbench preset without saved edits", () => {
  const menu = wb.menuRecipe({});
  assert.equal(wb.defaultMenuSize, "md");
  assert.equal(menu.height, 28);
  assert.equal(menu.icons, true);
  assert.deepEqual(menu.surface, { inset: 4, radius: 0, offset: 4, duration: 150 });
  assert.deepEqual(wb.controlSizes.map(size => {
    const r = wb.menuRecipe({}, size);
    return [r.height, r.padding, r.radius, r.icon, r.gap, r.text.size, r.text.weight, r.text.line];
  }), [
    [24, 6, 0, 12, 6, "xs", "regular", "tight"],
    [28, 8, 0, 14, 8, "sm", "regular", "tight"],
    [32, 8, 0, 16, 8, "md", "regular", "tight"],
  ]);
  assert.deepEqual(Object.fromEntries(wb.menuPartIds.map(id => [id, wb.menuRole(id, {})])), {
    fill: "bg-neutral-subtle", border: "border-subtle", item: "text-normal",
    icon: "text-subtle", divider: "border-subtle",
  });
});

test("Menu inherits the Select popup until overridden without changing Select", () => {
  const select={menu:{radius:6,duration:200},roles:{item:"text-strong",border:"border-normal"}};
  const menu={size:"sm",surface:{radius:0},roles:{item:"text-normal"},icons:false,
    sizes:{sm:{...wb.inputGeometry("sm"),icon:24}}};
  const read=patch=>wb.readChanges(JSON.stringify({select,menu:{...menu,...patch}}));
  assert.deepEqual(read({}),{select,menu});
  assert.equal(wb.menuRecipe(read({})).height,24);
  assert.equal(wb.menuRecipe(read({})).surface.duration,200);
  assert.equal(wb.menuRecipe(read({})).surface.radius,0);
  assert.equal(wb.selectRecipe(read({})).menu.radius,6);
  assert.equal(wb.menuRole("divider",read({})),"border-normal");
  assert.equal(wb.menuRole("item",{select}),"text-strong");
  assert.ok(wb.usages("text-normal",read({})).includes("Menu / Label"));
  assert.deepEqual(wb.controlSizeIssues(read({})),[]);
  assert.ok(wb.controlSizeIssues(read({icons:true})).some(s=>s.includes("Menu sm")));
  for(const patch of [{size:"xl"},{surface:{offset:60}},{roles:{item:"border-normal"}},{icons:0},{sizes:{sm:null}}])
    assert.deepEqual(read(patch),{select});
});

test("Menu checks text and icons against the actual background and overlays", () => {
  const changes={menu:{roles:{fill:"bg-neutral-subtle"}}};
  const pair=resolve(changes);
  for(const mode of wb.modes){
    const colors=pair[mode];
    const checks=wb.menuChecks(colors,changes);
    assert.equal(checks.filter(c=>c.min===4.5).length,3);
    assert.ok(checks.every(c=>c.score>=c.min));
    const broken=wb.menuChecks({...colors,"--text-normal":colors["--bg-neutral-subtle"]},changes);
    assert.ok(broken.some(c=>c.name==="Label / pressed" && c.score<c.min));
  }
});

test("Tooltip and Slider settings validate independently and preserve neighboring edits", () => {
  const input = {size:"md"};
  const tooltip = {variant:"Neutral", delay:0, duration:0, text:{size:"sm",weight:"regular",line:"tight"}};
  const slider = {thumb:16, track:6, growth:0, roles:{handle:"text-normal"}};
  const read = changes=>wb.readChanges(JSON.stringify({input,tooltip,slider,...changes}));
  assert.deepEqual(read({}),{input,tooltip,slider});
  assert.equal(wb.tooltipRecipe(read({})).delay,0);
  assert.equal(wb.tooltipRecipe(read({})).ink,"text-strong");
  assert.ok(wb.usages("text-normal",read({})).includes("Slider / Thumb"));
  assert.ok(wb.usages("text-strong",read({})).includes("Tooltip / Text"));
  for(const entry of [null,[],{delay:-1},{variant:"Light"},{text:null},{padding:17},{duration:7}])
    assert.deepEqual(read({tooltip:entry}),{input,slider});
  for(const entry of [null,[],{thumb:30},{track:0},{roles:{rail:"text-strong"}},{roles:{bad:"text-normal"}}])
    assert.deepEqual(read({slider:entry}),{input,tooltip});
});

test("Tooltip text and slider parts check actual semantic pairs in both modes", () => {
  for(const variant of ["Inverted","Neutral"]){
    const changes={tooltip:{variant}};
    const pair=resolve(changes);
    const {ink,fill}=wb.tooltipRecipe(changes);
    for(const mode of wb.modes){
      const colors=pair[mode];
      assert.ok(wb.tooltipChecks(colors,changes)[0].score>=4.5);
      assert.equal(wb.tooltipChecks({...colors,["--"+ink]:colors["--"+fill]},changes)[0].score,1);
      assert.ok(wb.sliderChecks(colors,changes).every(c=>c.score>=3));
      const broken={...colors,"--border-normal":colors["--text-strong"]};
      assert.ok(wb.sliderChecks(broken,changes).every(c=>c.score<3));
    }
  }
});

test("Input saves geometry by size and drops invalid edits without losing other controls", () => {
  const md = {...wb.inputGeometry("md"), radius:4, icon:17, gap:8};
  const input = {size:"md", sizes:{md}, variant:"soft", duration:0, roles:{value:"text-strong"}};
  const other = {heights:{md:29}, select:{size:"sm"}};
  const read = patch => wb.readChanges(JSON.stringify({...other,input:{...input,...patch}}));
  assert.deepEqual(read({}), {...other,input});
  const r = wb.inputRecipe(read({}));
  assert.equal(r.height,29);
  assert.equal(r.radius,4);
  assert.equal(r.duration,0);
  assert.equal(wb.inputRecipe(read({}),"sm").radius,0);
  assert.ok(wb.usages("text-strong",read({})).includes("Input / Value"));
  for (const patch of [{variant:"ghost"},{size:"xl"},{duration:-1},{roles:{value:"border-subtle"}},
    {sizes:{md:{...md,radius:42}}},{sizes:{md:null}}])
    assert.deepEqual(read(patch),other);
  const large = read({sizes:{sm:{...md,icon:24}}});
  assert.ok(wb.controlSizeIssues(large).some(issue=>issue.includes("Input sm")));
});

test("Input checks value, placeholder, icons and focus across variants", () => {
  for (const variant of wb.inputVariants) {
    const changes = {input:{variant}};
    const pair = resolve(changes);
    for (const mode of wb.modes) {
      const colors = pair[mode];
      const checks = wb.inputChecks(colors,changes);
      assert.equal(checks.filter(c=>c.min===4.5).length,6);
      assert.ok(checks.every(c=>c.score>=c.min));
      const fill = variant==="soft" ? colors["--bg-neutral-normal"] : colors["--canvas"];
      const broken = wb.inputChecks({...colors,"--text-subtle":fill},changes);
      assert.ok(broken.some(c=>c.name==="Placeholder / rest" && c.score<c.min));
    }
  }
});

test("Line tabs retain applied presets and keep icon and underline spacing independent", () => {
  assert.equal(wb.lineTabDefaults.size,"sm");
  assert.deepEqual(wb.controlSizes.map(size => {
    const r = wb.lineTabRecipe({}, size);
    return [r.height, r.padding, r.gap, r.text.size, r.text.weight, r.thickness, r.lineGap];
  }), [
    [24,6,12,"xs","medium",1,2],
    [28,8,8,"sm","medium",1,2],
    [32,6,10,"sm","medium",1,2],
  ]);
  const tabs = {layout:"Label"};
  const lg = {padding:6, gap:10, text:wb.tabDefaults.text, icon:18, iconGap:3, lineGap:2};
  const saved = {layout:"Trailing", icons:{Composer:"Drafts", Tabs:null}, sizes:{lg}};
  const read = patch => wb.readChanges(JSON.stringify({tabs,lineTabs:{...saved,...patch}}));
  assert.deepEqual(read({}), {tabs,lineTabs:saved});
  assert.equal(wb.lineTabRecipe(read({})).lineGap, 2);
  assert.equal(wb.lineTabRecipe(read({}),"sm").lineGap, 2);
  assert.deepEqual(wb.controlSizeIssues(read({})), []);
  const tooTall = read({sizes:{lg:{...lg,icon:24,lineGap:6}}});
  assert.ok(wb.controlSizeIssues(tooTall).some(issue=>issue.includes("Line tabs lg")));
  for (const invalid of [{layout:"Above"}, {icons:{Other:"Drafts"}}, {icons:{Tabs:4}},
    ...[{icon:25},{iconGap:13},{lineGap:-1}].map(patch=>({sizes:{lg:{...lg,...patch}}}))])
    assert.deepEqual(read(invalid), {tabs});
});

test("Line tab geometry and bindings persist independently of segmented tabs", () => {
  const tabs = {gap: 3};
  const lineTabs = {size:"lg", thickness:1, duration:0, roles:{indicator:"text-strong"},
    sizes:{lg:{gap:24,padding:0,text:wb.tabDefaults.text}}};
  const read = patch => wb.readChanges(JSON.stringify({tabs,lineTabs:{...lineTabs,...patch}}));
  assert.deepEqual(read({}), {tabs,lineTabs});
  assert.equal(wb.lineTabRecipe(read({})).height, 32);
  assert.equal(wb.lineTabRecipe(read({})).gap, 24);
  assert.equal(wb.tabRecipe(read({})).gap, 3);
  assert.equal(wb.lineTabRole("indicator",read({})), "text-strong");
  for (const patch of [{thickness:0},{roles:{indicator:"bg-neutral"}},{sizes:{md:null}},{duration:-1}])
    assert.deepEqual(read(patch), {tabs});
  const pair = resolve(read({}));
  for (const mode of wb.modes) {
    const checks = wb.lineTabChecks(pair[mode],read({}));
    assert.ok(checks.every(c=>c.score>=c.min));
    assert.equal(checks.filter(c=>c.role==="text-strong" && c.min===3).length,3);
  }
});

test("Select checks trigger and menu labels against rest and overlay colors", () => {
  const pair = resolve({});
  for (const mode of wb.modes) {
    const colors = pair[mode];
    const checks = wb.selectChecks(colors, {});
    assert.equal(checks.filter(check => check.min === 4.5).length, 12);
    assert.ok(checks.every(c => c.score >= c.min));
    const broken = wb.selectChecks({...colors, "--text-strong":colors["--bg-neutral-strong"]},
      {select:{roles:{active:"text-strong"}}});
    assert.ok(broken.some(c => c.name === "Selected / rest" && c.score < c.min));
  }
});

test("Workbench tabs preserve valid design decisions and reject invalid edits in isolation", () => {
  const tabs = { inset: 4, duration: 0, text: wb.tabDefaults.text, roles: { selection: "bg-neutral-strong" } };
  const read = value => wb.readChanges(JSON.stringify({ tabs: value, curve: 20 }));
  assert.deepEqual(read(tabs), { tabs, curve: 20 });
  assert.ok(wb.usages("bg-neutral-strong", { tabs }).includes("Tabs / Selection"));
  for (const invalid of [{ padding: 60 }, { inset: -1 }, { duration: 15 }, { text: { size: "xxl" } },
    { roles: { track: "text-normal" } }, { roles: { label: "grey-100" } }, { unknown: 1 }]) {
    assert.deepEqual(read(invalid), { curve: 20 });
  }
});

test("Workspace tab presets keep earlier medium settings, motion and icon choices", () => {
  const original = {padding: 11, duration: 90, roles:{selection:"bg-neutral-strong"}};
  const tabs = {...original, size:"lg", layout:"Trailing", icons:{Personal:"Notes", All:null},
    sizes: {sm:{padding:5},lg:{icon:21,iconGap:9}}};
  const read = value => wb.readChanges(JSON.stringify({tabs:value, curve:20}));
  assert.deepEqual(read(original).tabs, original);
  assert.deepEqual(read(tabs).tabs, tabs);
  assert.equal(wb.tabRecipe({tabs}).padding, 11);
  assert.equal(wb.tabRecipe({tabs},"sm").padding, 5);
  assert.equal(wb.tabRecipe({tabs},"lg").height, 24);
  assert.equal(wb.tabRecipe({tabs},"lg").icon, 21);
  assert.equal(wb.tabRecipe({tabs},"lg").duration, 90);
  for (const bad of [{size:"other"}, {layout:"Top"}, {icons:{Other:"Home"}},
    {sizes:{sm:{roles:{}}}}, {sizes:{lg:{icon:99}}}, {sizes:{md:{height:25}}}])
    assert.deepEqual(read(bad), {curve:20});
});

test("Workspace tabs preserve the applied geometry and leading icons", () => {
  assert.deepEqual(wb.workspaceTabDefaults, {size:"sm", layout:"Leading"});
  assert.deepEqual(wb.controlSizes.map(id => {
    const {height, inset, padding, gap, icon, iconGap, radius, text} = wb.tabRecipe({}, id);
    return [height, inset, padding, gap, icon, iconGap, radius, text.size, text.weight];
  }), [
    [20, 2, 7, 2, 14, 6, 0, "xs", "medium"],
    [22, 3, 8, 6, 15, 6, 0, "xs", "medium"],
    [24, 4, 14, 4, 16, 8, 0, "sm", "regular"],
  ]);
});

test("Retiring the selection role preserves saved sizes and strong bindings", () => {
  const retired = "bg-neutral-selected";
  const strong = "bg-neutral-strong";
  assert.ok(!wb.roleIds.includes(retired));
  assert.equal(wb.tabRole("selection", {}), strong);
  for (const legacy of [true, false]) {
    const saved = wb.readChanges(JSON.stringify({
      roles: {[retired]: ["tint-100","tint-900"], [strong]: ["grey-150","grey-850"]},
      tabs: {gap:3, roles:{selection:retired}}, sidebar:{selection:retired},
      composer:{selection:retired}, surfaces:{"--selected":retired}
    }), legacy);
    assert.deepEqual(saved.roles, {[strong]: ["grey-150","grey-850"]});
    assert.deepEqual(saved.tabs, {gap:3, roles:{selection:strong}});
    assert.equal(saved.sidebar.selection, strong);
    assert.equal(saved.composer.selection, strong);
    assert.equal(saved.surfaces["--selected"], strong);
    assert.deepEqual(wb.readChanges(JSON.stringify(saved)), saved);
  }
});

test("Strong neutral ink uses opposite endpoints and preserves contrast order", () => {
  const changes = {tabs:{roles:{active:"text-strong",label:"text-normal"}}};
  assert.deepEqual(wb.readChanges(JSON.stringify(changes)),changes);
  const pair = resolve(changes);
  for (const mode of wb.modes) {
    const colors = pair[mode];
    assert.equal(colors["--text-strong"],pair.palette[mode === "light" ? "grey-1000" : "grey-0"]);
    assert.equal(wb.tabChecks(colors,changes).find(c=>c.name==="Selected / rest").role,"text-strong");
  }
  assert.deepEqual(wb.failures(appearance.builtins[0],pair),[]);
  const broken = resolve({roles:{"text-strong":["grey-650","grey-350"]}});
  assert.ok(wb.failures(appearance.builtins[0],broken).some(s=>s.includes("Text contrast")));
});

test("Workbench tabs check selected and unselected layers and reject invisible selection", () => {
  const pair = resolve({});
  for (const mode of wb.modes) {
    const colors = pair[mode];
    const checks = wb.tabChecks(colors, {});
    for (const [label, surface] of [["Selected", "--bg-neutral-strong"], ["Unselected", "--raised"]]) {
      for (const state of ["hover", "pressed"]) {
        const bg = foundations.compositeColor(colors["--overlay-" + state], colors[surface]);
        const check = checks.find(c => c.name === label + " / " + state);
        assert.equal(check.score, foundations.contrastRatio(colors["--text-normal"], bg));
      }
    }
  }
  const broken = resolve({ tabs: { roles: { selection: "bg-neutral-normal" } } });
  assert.ok(wb.failures(appearance.builtins[0], broken).some(issue => issue.includes("Tabs / Selection on track")));
});

test("legacy assignments keep their primitive bindings and survive a second save", () => {
  const old = { roles: { "bg-neutral-normal": ["grey-0", "grey-1000"], "bg-neutral-interactive": ["grey-40","grey-960"] },
    composer: { background: "bg-neutral-interactive", actionHover: "bg-brand-strong-hover" },
    surfaces: { "--hover":"bg-neutral-interactive-hover", "--canvas":"bg-neutral-normal" },
    typography: { sizes: { lg:16 } } };
  const migrated = wb.readChanges(JSON.stringify(old), true);
  assert.deepEqual(migrated.surfaces, { "--canvas": "bg-neutral" });
  assert.deepEqual(migrated.composer, { background:"bg-neutral-normal" });
  assert.equal(resolve(migrated).dark["--bg-neutral-normal"], resolve({}).palette["grey-960"]);
  assert.equal(wb.typography(migrated.typography).size("lg"), 16);
  assert.deepEqual(wb.readChanges(JSON.stringify(migrated)), migrated);
});

test("applied Workbench settings seed new libraries without duplicating saved Brown", () => {
  const library = appearance.themeLibrary(null,null,null);
  assert.equal(library.active, "graphite");
  const brown = library.themes.find(t => t.name === "Brown");
  assert.deepEqual(brown.value, { ...appearance.defaults, hue:81, tint:21, contrast:13 });
  brown.id = "existing";
  brown.value.tint = 30;
  assert.deepEqual(appearance.themeLibrary(JSON.stringify(library),null,null),library);
  assert.equal(wb.defaultCurve,25);
  assert.deepEqual(wb.steps.map(wb.typography().size), [11,14,16,17,22,28,36,48]);
  assert.deepEqual(wb.weights, { regular:300, medium:400, strong:470 });
  assert.deepEqual(wb.sidebarText.rows, {size:"xs",weight:"regular",line:"tight"});
});

test("shared primitives propagate through role bindings and surface overrides", () => {
  const changes={raw:{"grey-75":"#eeeeff"},surfaces:{"--body":"text-subtle"},type:{nav:{size:16,weight:450,leading:1.4}}};
  const loaded=wb.readChanges(JSON.stringify(changes));
  const pair=resolve(loaded);
  assert.equal(pair.dark["--foreground"],"#eeeeff");
  assert.equal(pair.dark["--body"],pair.dark["--dim"]);
  assert.notEqual(pair.light["--foreground"],"#eeeeff");
  assert.match(wb.typeVariables(loaded)["--type-nav"],/450 16px/);
  assert.deepEqual(wb.readChanges('{"raw":{"grey-75":"invalid"}}'),{});
  assert.deepEqual(wb.readChanges('{"surfaces":{"--body":"bg-neutral-normal"}}'),{});
});

test("Workbench text sizes carry default leading with independent weight and line overrides", () => {
  const edits = {
    typography: { sizes: { md: 15.5 }, line: { md: "relaxed" }, weights: { medium: 460 }, leading: { relaxed: 1.6 } },
    sidebarText: { rows: { size: "md", weight: "medium", line: "auto" } },
  };
  const loaded = wb.readChanges(JSON.stringify(edits));
  assert.deepEqual(loaded, edits);
  const vars = wb.typeVariables(loaded);
  assert.equal(vars["--text-md"], "15.5px");
  assert.equal(vars["--text-md-leading"], "var(--leading-relaxed)");
  assert.equal(vars["--leading-relaxed"], "1.6");
  assert.equal(vars["--weight-medium"], "460");
  assert.equal(vars["--text-3xl"], "36px");
  assert.equal(vars["--text-4xl"], "48px");
  assert.equal(vars["--type-nav"], undefined);
  assert.equal(wb.textFont(loaded.sidebarText.rows), "var(--weight-medium) var(--text-md)/var(--text-md-leading) var(--face)");
  assert.match(wb.textFont({ ...loaded.sidebarText.rows, line: "tight" }), /var\(--leading-tight\)/);
});

test("Workbench accepts 11px only for xs and retains explicit overrides", () => {
  assert.equal(wb.typeVariables({})["--text-xs"], "11px");
  for (const xs of [11, 11.5, 13]) {
    const edits = { typography: { sizes: { xs } } };
    assert.deepEqual(wb.readChanges(JSON.stringify(edits)), edits);
  }
  for (const sizes of [{ xs: 10.5 }, { sm: 11.5 }]) {
    assert.deepEqual(wb.readChanges(JSON.stringify({ typography: { sizes } })), {});
  }
});

test("Workbench rejects unordered scales and unknown modifiers", () => {
  assert.deepEqual(wb.typeIssues(), []);
  for (const typography of [{ sizes: { md: 17 } }, { weights: { medium: 300 } }, { leading: { tight: 1.6 } }]) {
    assert.ok(wb.typeIssues(typography).length);
    assert.deepEqual(wb.readChanges(JSON.stringify({ typography })), {});
  }
  assert.deepEqual(wb.readChanges('{"typography":{"line":{"md":"missing"}}}'), {});
  assert.deepEqual(wb.readChanges('{"sidebarText":{"rows":{"size":"4xl","weight":"regular","line":"auto"}}}'), {});
});

test("sidebar decisions reference roles directly and retain saved assignments", () => {
  const migrated = wb.readChanges(JSON.stringify({ surfaces: { "--rail": "bg-neutral-normal", "--body": "text-subtle" } }), true);
  assert.deepEqual(migrated.sidebar, { background: "bg-neutral" });
  assert.deepEqual(migrated.surfaces, { "--body": "text-subtle" });
  assert.ok(wb.usages("bg-neutral", migrated).includes("Sidebar / Background"));
  assert.ok(!wb.usages("bg-neutral-subtle", migrated).includes("Sidebar / Background"));
  assert.equal(resolve(migrated).dark["--rail"], undefined);
  assert.equal(resolve(migrated).dark["--canvas"], resolve({}).dark["--canvas"]);
  const shared = { ...migrated, roles: { "bg-neutral": ["grey-50", "grey-950"] } };
  const pair = resolve(shared);
  assert.equal(pair.dark["--canvas"], pair.palette["grey-950"]);
  assert.equal(pair.dark["--" + wb.assignment("background", shared)], pair.dark["--canvas"]);
  assert.deepEqual(wb.readChanges('{"sidebar":{"label":"bg-neutral-normal"}}'), {});
});

test("sidebar contrast uses composited overlays on both selected and ordinary rows", () => {
  const theme = appearance.builtins[0];
  const pair = resolve({});
  const colors = pair.dark;
  const checks = wb.sidebarChecks(colors, {});
  for (const selected of [false, true]) {
    const fill = colors[selected ? "--bg-neutral-strong" : "--bg-neutral-subtle"];
    const pressed = foundations.compositeColor(colors["--overlay-pressed"], fill);
    assert.equal(checks.find(c => c.name === "Active label · " + (selected ? "Selected · " : "") + "Pressed").score,
      foundations.contrastRatio(colors["--text-normal"], pressed));
  }
  const invalid = resolve({ roles: { "overlay-hover": ["black-4", "white-9"] } });
  assert.ok(wb.failures(theme, invalid).some(p => p.includes("dark · Pressed opacity")));
  assert.deepEqual(wb.readChanges('{"roles":{"overlay-hover":["grey-0","grey-1000"]}}'), {});
  assert.deepEqual(wb.readChanges('{"raw":{"black-4":"#ffffff"}}'), {});
});

test("composer assignments round trip independently of sidebar and workspace roles", () => {
  const edits = {
    composer: { background: "bg-neutral-subtle", controls: "text-normal" },
    composerText: { input: { size: "md", weight: "medium", line: "relaxed" } },
  };
  const saved = wb.readChanges(JSON.stringify(edits));
  assert.deepEqual(saved, edits);
  assert.equal(wb.composerRole("background", saved), "bg-neutral-subtle");
  assert.ok(wb.usages("bg-neutral-subtle", saved).includes("Composer / Background"));
  assert.ok(!wb.usages("bg-neutral-normal", saved).includes("Composer / Background"));
  assert.equal(resolve(saved).dark["--raised"], resolve({}).dark["--raised"]);
  assert.equal(wb.assignment("label", saved), "text-normal");
  assert.deepEqual(wb.readChanges('{"composer":{"controls":"grey-50"}}'), {});
  assert.deepEqual(wb.readChanges('{"composerText":{"input":{"size":"md","weight":"unknown","line":"auto"}}}'), {});
});

test("composer checks selected tool overlays and blocks a disappearing border", () => {
  const colors = resolve({}).light;
  const bg = foundations.compositeColor(colors["--overlay-pressed"], colors["--bg-neutral-strong"]);
  const selected = wb.composerChecks(colors, {}).find(c => c.name === "Active control · Selected · Pressed");
  assert.equal(selected.score, foundations.contrastRatio(colors["--text-normal"], bg));
  const failed = resolve({ roles: { "border-normal": ["grey-50", "grey-750"] } });
  assert.ok(wb.failures(appearance.builtins[0], failed).some(s => s.includes("light · Composer / Border")));
});

test("the neutral curve preserves custom stops and other families", () => {
  const initial = resolve({});
  const edited = resolve(wb.readChanges('{"curve":15,"raw":{"grey-75":"#eeeeff"}}'));
  assert.notEqual(edited.palette["grey-350"], initial.palette["grey-350"]);
  assert.equal(edited.dark["--text-normal"], "#eeeeff");
  assert.equal(edited.palette["brand-400"], initial.palette["brand-400"]);
  assert.deepEqual(wb.readChanges('{"curve":100}'), {});
});

test("previous appearance and saved directions seed the theme library only once", () => {
  const value = { ...appearance.defaults, contrast: 71 };
  const old = JSON.stringify({ presets: [
    { name: "Old study", tokens: {} },
    { name: "Ink", rationale: "Deeper", tokens: { appearance: value } },
  ] });
  const library = appearance.themeLibrary(null, JSON.stringify(value), old);
  const selected = library.themes.find(t => t.id === library.active);
  assert.equal(selected.name, "Ink");
  assert.equal(selected.rationale, "Deeper");
  assert.equal(library.themes.length, appearance.builtins.length + 2);
  const saved = { ...library, active: "paper" };
  assert.deepEqual(appearance.themeLibrary(JSON.stringify(saved), null, old), saved);
  assert.equal(appearance.themeLibrary(null, JSON.stringify(value), null).active, "previous");
});

test("only the linked brand accent follows edits to the primary definition", () => {
  const action = (accent, brand) => appearance.appearanceVariables({ ...appearance.defaults, accent }, true, brand)["--primary"];
  assert.notEqual(action("brand", "#008080"), action("brand", "#ff0000"));
  assert.equal(action("#999999", "#008080"), action("#999999", "#ff0000"));
});

test("appearance bounds invalid preferences and preserves readable surfaces", () => {
  assert.deepEqual(appearance.normalize({ accent: "bad", hue: NaN }), appearance.defaults);
  for (const dark of [true, false]) {
    for (const accent of ["", "#ffffff", "#000000", "#ffff00", "#8070ee"]) {
      for (const contrast of [0, 50, 100]) {
        const v = appearance.appearanceVariables({ ...appearance.defaults, accent, tint: 100, intensity: 100, contrast }, dark);
        for (const [fg, bg] of [["--foreground", "--selected"], ["--dim", "--raised"], ["--secondary-ink", "--hover"], ["--primary-foreground", "--primary"]]) {
          const ratio = foundations.contrastRatio(v[fg], v[bg]);
          assert.ok(ratio >= 4.5, JSON.stringify({dark, accent, contrast, fg, bg, ratio}));
        }
      }
    }
  }
});
const { resolveInk, harmonise, optimiseFill } = loadSource("../src/lib/context-ink.ts", { "./color-foundations": foundations });

test("tinted ink and optimised fills preserve readable hierarchy across both modes", () => {
  const ends = ["#fff", "#18161e"];
  for (const page of ends) {
    for (const family of ["amber", "green", "red", "purple"]) {
      const fill = foundations.physicalRamps[family][page === "#fff" ? 600 : 400];
      assert.deepEqual(harmonise(fill, page, ends, 0), resolveInk(fill, page, ends, "Context"));
      assert.ok(harmonise(fill, page, ends, .8).subtle.contrast >= 4.5);
      for (const polarity of ["Auto", "Light", "Dark"]) {
        const next = optimiseFill(fill, ends, 8, polarity, .8);
        const ink = harmonise(next, page, ends, .8, 8);
        assert.ok(ink.strong.contrast >= 8, family + polarity);
        assert.ok(ink.normal.contrast >= 7);
        assert.ok(ink.subtle.contrast >= 4.5);
        assert.ok(ink.strong.contrast > ink.normal.contrast);
      }
    }
  }
});

test("context ink preserves useful contrast and flags fills with limited headroom", () => {
  const ends = ["#fff", "#18161e"];
  for (const page of ends) {
    const opposite = ends.find(value => value !== page);
    const fixed = resolveInk(opposite, page, ends, "Fixed");
    const alpha = resolveInk(opposite, page, ends, "Alpha");
    const adapted = resolveInk(opposite, page, ends, "Context");
    assert.equal(fixed.normal.value, resolveInk(page, page, ends, "Fixed").normal.value);
    assert.notEqual(alpha.normal.value, fixed.normal.value);
    assert.ok(adapted.strong.contrast > adapted.normal.contrast);
    assert.ok(adapted.normal.contrast > adapted.subtle.contrast);
    assert.ok(adapted.subtle.contrast >= 4.5);
    assert.ok(adapted.line.contrast < adapted.subtle.contrast);
    const constrained = resolveInk("#777", page, ends, "Context");
    assert.ok(constrained.strong.limited);
    assert.ok(constrained.normal.limited);
  }
});
const neutral = loadSource("../src/lib/interfere-neutrals.ts");
test("Periwinkle replaces retired defaults without changing authored ramp stops or button settings", () => {
  const { adoptPeriwinkle, initialStudy, buttonDefaults } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  const old = { ...brand.starterPalettes.brand, 600: "#5a47d7", 700: "#434343" };
  const next = brand.adoptBrandRamp(old);
  assert.equal(next[600], brand.starterPalettes.brand[600]);
  assert.equal(next[700], "#434343");
  assert.equal(old[600], "#5a47d7");
  const draft = adoptPeriwinkle({ ...initialStudy, accent: "#6321f2", button: { start: "#7343fa", end: "#221133", angle: 90 } });
  assert.equal(draft.accent, brand.periwinkle);
  assert.deepEqual(draft.button, { end: "#221133", angle: 90 });
  for (const color of [buttonDefaults.start, buttonDefaults.end]) {
    assert.ok(foundations.contrastRatio("#fff", color) >= 4.5);
  }
});
test("Overused Grotesk preserves independent features and swaps competing digit sets", () => {
  const { alternates, defaultFeatures, toggleFeature, featureSettings } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  assert.equal(Object.keys(alternates).length, 17);
  assert.deepEqual(defaultFeatures, ["ss02"]);
  assert.match(featureSettings(), /"ss02" 1/);
  assert.match(featureSettings(), /"ss11" 0/);
  assert.match(featureSettings(toggleFeature(defaultFeatures, "ss11")), /"ss11" 1/);
  assert.match(featureSettings([]), /"ss02" 0/);
  const active = ["ss01", "cv05", "cv02", "cv04"].reduce(toggleFeature, defaultFeatures);
  assert.deepEqual(active, ["ss02", "ss01", "cv05", "cv04"]);
  assert.deepEqual(toggleFeature(active, "ss02"), ["ss01", "cv05", "cv04"]);
});
test("neutral tint follows each accent in both modes and can be removed", () => {
  const { initialStudy, accents, studyFills } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  const Color = require("colorjs.io").default;
  for (const dark of [true, false]) for (const accent of Object.values(accents)) {
    const hue = new Color(accent).to("oklch").coords[2];
    for (const key of ["normal","subtle"]) {
      const value = tint => new Color(studyFills(dark,{...initialStudy,accent,tint})[key]).to("oklch").coords;
      assert.ok(value(0)[1] < .001);
      assert.ok(value(80)[1] > .003);
      assert.ok(Math.abs(value(80)[2]-hue) < 12);
    }
  }
});
test("monochrome removes tint and editing one accent preserves its counterpart", () => {
  const { initialStudy, neutralAccent, studyFills } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  const Color = require("colorjs.io").default;
  for (const dark of [true, false]) {
    const fills = studyFills(dark, { ...initialStudy, accent: neutralAccent, tint: 100 });
    for (const fill of Object.values(fills)) {
      assert.ok(new Color(fill).to("oklch").coords[1] < 0.001);
    }
  }
  const edited = { ...initialStudy, darkAccent: "oklch(75% 0.1 310)" };
  assert.deepEqual(studyFills(false, edited), studyFills(false, initialStudy));
  assert.notEqual(studyFills(true, edited).brand, studyFills(true, initialStudy).brand);
});
test("study matches divider ratios across controls and reports text polarity", () => {
  const { initialStudy, accents, studyFills, studyRoles, studyLc } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  for (const dark of [false,true]) for (const separation of [1,12]) {
    const {normal,subtle} = studyFills(dark,{...initialStudy,separation,lightness:88,darkness:40});
    assert.equal(studyLc(studyRoles(normal,18).strong, normal)<0,dark);
    for (const fill of [normal,subtle,...Object.values(accents)]) {
      const ink=studyRoles(fill,18,1.5);
      assert.ok(Math.abs(foundations.contrastRatio(ink.line,fill)-1.5)<0.01);
    }
  }
});
test("study inks adapt to the fill and retain emphasis order", () => {
  const { initialStudy, studyFills, studyRoles } = loadSource("../src/lib/tokens/study.ts", { "../color-foundations": foundations, "../brand": brand });
  for (const dark of [true, false]) for (const separation of [1, 12]) {
    const fills = studyFills(dark, { ...initialStudy, separation });
    for (const fill of [...Object.values(fills), "#5a47d7", "#add18a"]) {
      const ink = studyRoles(fill, 18);
      const ratio = color => foundations.contrastRatio(color, fill);
      assert.ok(ratio(ink.strong) >= 4.5);
      assert.ok(ratio(ink.strong) > ratio(ink.normal) && ratio(ink.normal) > ratio(ink.subtle));
      assert.ok(ratio(studyRoles(fill, 50).line) > ratio(ink.line));
    }
  }
});
const nomenclature = loadSource("../src/lib/color-nomenclature.ts");
const patterns = loadSource("../src/lib/background-patterns.ts");
const greyNaming = loadSource("../src/lib/grey-naming.ts");
const recipes = loadSource("../src/lib/component-recipes.ts");
const { adoptConcreteFoundations, adoptDesignDirection, createDesignSystem, adoptTypographyDefaults, adoptInterfereNeutrals, resolveColors, systemVariables, systemCss, tokenNameAvailable, assignSentiment, colorDefinition, recommendedColorPair, upgradeColorSystem, upgradeFoundations, applyTypeScale } = loadSource("../src/lib/design-system.ts", { "@/lib/brand": brand, "@/lib/color-foundations": foundations, "@/lib/interfere-neutrals": neutral, "@/lib/color-nomenclature": nomenclature, "@/lib/background-patterns": patterns, "@/lib/grey-naming": greyNaming, "@/lib/component-recipes": recipes });
const source = {
  palettes: brand.starterPalettes,
  colors: brand.semanticColors(brand.starterPalettes),
  typography: { sans: brand.baseFont, serif: brand.baseFont, baseSize: 16, bodyWeight: 300, headingWeight: 300, labelWeight: 400, lineHeight: 1.55, tracking: 0 },
  layout: { gutter: 48, pageWidth: 1160, sectionGap: 88, radius: 8, density: 1 },
};

test("typography adoption preserves saved directions and subsequent edits", () => {
  const saved = createDesignSystem({ ...source, typography: { ...source.typography, tracking: 0.03 } });
  saved.definitions.find((entry) => entry.id === "weight-text").name = "body-weight";
  const working = adoptTypographyDefaults(saved);
  assert.equal(saved.definitions.find((entry) => entry.id === "weight-text").value, 300);
  assert.equal(working.definitions.find((entry) => entry.id === "weight-text").value, 400);
  assert.equal(working.definitions.find((entry) => entry.id === "weight-title").value, 500);
  assert.equal(working.definitions.find((entry) => entry.id === "weight-label").value, 500);
  assert.equal(systemVariables(working, source.palettes, false)["--text-md-weight"], "var(--body-weight)");
  assert.equal(working.typography.find((entry) => entry.id === "title-md").letterSpacing, "tracking-default");
  assert.equal(working.definitions.find((entry) => entry.id === working.typography.find((entry) => entry.id === "text-md").letterSpacing).value, 0);
  working.definitions.find((entry) => entry.id === "weight-text").value = 500;
  const restored = adoptTypographyDefaults(JSON.parse(JSON.stringify(working)));
  assert.equal(restored.definitions.find((entry) => entry.id === "weight-text").value, 500);
  assert.equal(restored.definitions.length, working.definitions.length);
});

test("brand direction preserves colors and references through semantic renames", () => {
  const old = adoptInterfereNeutrals(createDesignSystem(source));
  const current = adoptDesignDirection(old);
  for (const dark of [false, true]) assert.deepEqual(resolveColors(current, source.palettes, dark), resolveColors(old, source.palettes, dark));
  const role = current.colors.find((entry) => entry.id === "secondary");
  assert.equal(role.name, "bg-neutral-interactive");
  assert.ok(role.aliases.includes("bg-control"));
  role.name = "bg-neutral-action";
  const vars = systemVariables(current, source.palettes, false);
  assert.equal(vars["--bg-control"], "var(--bg-neutral-action)");
  assert.equal(tokenNameAvailable(current, "primary", "bg-brand-strong", "bg-control"), false);
  for (const [key, value] of Object.entries(vars)) {
    const target = /^var\((--[^)]+)\)$/.exec(value)?.[1];
    if (target) { assert.notEqual(key, target); assert.ok(target in vars); }
  }
  for (const id of ["font-text", "font-title"]) {
    assert.match(current.definitions.find((entry) => entry.id === id).value, /Overused Grotesk/);
  }
  assert.equal(adoptDesignDirection(current), current);
});

test("pattern settings survive saves and export renamed semantic references", () => {
  const system = adoptDesignDirection(createDesignSystem(source));
  system.pattern = { ...patterns.defaultPattern, kind: "grid", spacing: 32 };
  system.colors.find((entry) => entry.id === "foreground").name = "text-ink";
  const restored = JSON.parse(JSON.stringify(system));
  const css = systemCss(restored, source.palettes);
  assert.match(css, /\.wb-pattern/);
  assert.match(css, /var\(--text-ink\) 30%/);
  assert.match(css, /background-size: 32px 32px/);
  for (const kind of ["dots", "lines", "grid", "diagonal"]) assert.ok(patterns.patternStyle({ ...restored.pattern, kind }, restored.colors).backgroundImage);
});

test("migration preserves custom light and dark values", () => {
  const system = createDesignSystem({ ...source, colors: { ...source.colors, primary: "#112233" }, darkColors: { primary: "#abcdef" } });
  assert.equal(resolveColors(system, source.palettes, false).primary, "#112233");
  assert.equal(resolveColors(system, source.palettes, true).primary, "#abcdef");
});
test("renaming definitions and semantics keeps consumer bindings", () => {
  const system = createDesignSystem(source);
  system.definitions.find((entry) => entry.id === "brand-600").name = "violet-core";
  system.colors.find((entry) => entry.id === "primary").name = "action-brand";
  const variables = systemVariables(system, source.palettes, false);
  assert.equal(variables["--action-brand"], "var(--violet-core)");
  assert.equal(variables["--primary"], "var(--action-brand)");
  assert.equal(variables["--bg-brand-strong"], "var(--action-brand)");
});
test("ramp edits propagate through references and inverse theme pairs swap", () => {
  const system = createDesignSystem(source);
  const palettes = { ...source.palettes, brand: { ...source.palettes.brand, 600: "#445566" } };
  colorDefinition(system, "purple", 600).value = "#445566";
  assert.equal(resolveColors(system, palettes, false).primary, "#445566");
  assert.equal(resolveColors(system, palettes, false).surfaceInverse, source.palettes.neutral[1000]);
  assert.ok(foundations.sameColor(resolveColors(system, palettes, true).surfaceInverse, "white"));
});
test("typography has only title and text roles with independent properties", () => {
  const system = createDesignSystem(source);
  assert.deepEqual([...new Set(system.typography.map((recipe) => recipe.role))], ["title", "text"]);
  assert.equal(system.typography.length, 12);
  const recipe = system.typography.find((entry) => entry.id === "title-xl");
  assert.equal(recipe.family, "font-title");
  assert.notEqual(recipe.size, recipe.lineHeight);
  assert.equal(systemVariables(system, source.palettes, false)["--title-xl-color"], "var(--text-neutral-strong)");
});
test("exports contain no self-references or missing variable targets", () => {
  const system = createDesignSystem(source);
  for (const dark of [false, true]) {
    const variables = systemVariables(system, source.palettes, dark);
    for (const [name, value] of Object.entries(variables)) {
      const reference = /^var\((--[^)]+)\)$/.exec(value)?.[1];
      if (reference) { assert.notEqual(name, reference); assert.ok(reference in variables, reference); }
    }
  }
  assert.match(systemCss(system, source.palettes), /\.dark/);
});
test("names reject collisions, invalid CSS names and compatibility aliases", () => {
  const system = createDesignSystem(source);
  for (const next of ["background", "font-sans", "title-md-size", "grey-50", "Bad Name", "color;}"]) assert.equal(tokenNameAvailable(system, "primary", "bg-brand-strong", next), false, next);
  assert.equal(tokenNameAvailable(system, "primary", "bg-brand-strong", "action-brand"), true);
});

test("all five physical ramps are complete, ordered and anchored", () => {
  const Color = require("colorjs.io").default;
  const system = createDesignSystem(source);
  for (const family of foundations.physicalFamilies) {
    const ramp = system.definitions.filter((entry) => entry.family === family);
    assert.equal(ramp.length, 13);
    let previous = 2;
    for (const entry of ramp) {
      const color = new Color(entry.value);
      assert.ok(color.inGamut("srgb", { epsilon: 0.0001 }), entry.name);
      const lightness = color.to("oklch").coords[0];
      assert.ok(lightness <= previous, entry.name);
      previous = lightness;
    }
  }
  assert.ok(foundations.sameColor(colorDefinition(system, "grey", 1000).value, "#18161e"));
  assert.ok(foundations.sameColor(colorDefinition(system, "purple", 500).value, brand.periwinkle));
});

test("sentiment reassignment keeps physical colors and unrelated bindings intact", () => {
  const system = createDesignSystem(source);
  const next = assignSentiment(system, "brand", "green");
  assert.equal(next.colors.find((role) => role.id === "primary").light, colorDefinition(next, "green", 600).id);
  assert.equal(next.colors.find((role) => role.id === "background").light, system.colors.find((role) => role.id === "background").light);
  assert.deepEqual(next.definitions, system.definitions);
});

test("explicit light and dark pairs maintain readable sentiment text", () => {
  const system = createDesignSystem(source);
  for (const purpose of foundations.sentiments) {
    const bg = system.colors.find((role) => role.name === `bg-${purpose}-weakest`);
    const text = system.colors.find((role) => role.name === `text-${purpose}-strong`);
    for (const mode of ["light", "dark"]) {
      const raw = (id) => system.definitions.find((entry) => entry.id === id).value;
      assert.ok(foundations.contrastRatio(raw(text[mode]), raw(bg[mode])) >= 4.5, `${purpose} ${mode}`);
    }
  }
  for (const family of foundations.physicalFamilies) {
    const next = assignSentiment(system, "brand", family);
    const role = next.colors.find((entry) => entry.id === "primaryForeground");
    const pair = recommendedColorPair(next, role);
    const fillPair = recommendedColorPair(next, next.colors.find((entry) => entry.id === "primary"));
    for (const mode of ["light", "dark"]) {
      const foreground = next.definitions.find((entry) => entry.id === pair[mode]).value;
      const fill = next.definitions.find((entry) => entry.id === fillPair[mode]).value;
      assert.ok(foundations.contrastRatio(foreground, fill) >= 4.5, `${family} ${mode}`);
    }
  }
});

test("version one migration preserves authored names and mode references", () => {
  const current = createDesignSystem(source);
  const old = { ...current, version: 1, sentiments: undefined, definitions: current.definitions.map((entry) => entry.family === "purple" ? { ...entry, family: undefined, name: entry.step === 600 ? "my-purple" : `brand-${entry.step}`, palette: { family: "brand", step: entry.step } } : entry) };
  const palettes = { ...source.palettes, brand: { ...source.palettes.brand, 600: "#6677cc" } };
  old.colors.find((entry) => entry.id === "primary").dark = "brand-600";
  const next = upgradeColorSystem(old, palettes);
  assert.equal(colorDefinition(next, "purple", 600).name, "my-purple");
  assert.equal(colorDefinition(next, "purple", 600).value, "#6677cc");
  assert.equal(next.colors.find((entry) => entry.id === "primary").dark, "brand-600");
  assert.deepEqual(next.typography, old.typography);
  assert.strictEqual(upgradeColorSystem(next, palettes), next);
});

test("foundation upgrade preserves custom recipes, names and values without rescaling", () => {
  const old = createDesignSystem(source);
  delete old.foundationVersion;
  delete old.typeScale;
  old.definitions.find((entry) => entry.id === "size-xl").value = 37;
  old.colors.find((entry) => entry.id === "card").name = "my-reading-plane";
  const next = upgradeFoundations(old);
  assert.equal(next.definitions.find((entry) => entry.id === "size-xl").value, 37);
  assert.equal(next.colors.find((entry) => entry.id === "card").name, "my-reading-plane");
  assert.deepEqual(next.typography, old.typography);
  assert.strictEqual(upgradeFoundations(next), next);
});

test("surface contracts and renamed consumer aliases remain connected", () => {
  const system = createDesignSystem(source);
  system.colors.find((entry) => entry.id === "card").name = "reading-plane";
  for (const dark of [false, true]) {
    const vars = systemVariables(system, source.palettes, dark);
    assert.equal(vars["--bg-surface"], "var(--reading-plane)");
    assert.equal(vars["--card"], "var(--reading-plane)");
    assert.equal(vars["--bg-neutral-surface"], "var(--reading-plane)");
    assert.ok(vars["--bg-control-hover"]);
    assert.ok(vars["--bg-sunken"]);
  }
  assert.equal(tokenNameAvailable(system, "primary", "bg-brand-strong", "bg-surface"), false);
  assert.equal(tokenNameAvailable(system, "card", "reading-plane", "bg-surface"), true);
  assert.equal(tokenNameAvailable(system, "card", "reading-plane", "card"), false);
});

test("type scale generates independent responsive tiers and survives JSON roundtrip", () => {
  const system = createDesignSystem(source);
  const scale = { desktop: { base: 18, ratio: 1.25 }, tablet: { base: 16, ratio: 1.2 }, mobile: { base: 15, ratio: 1.1 } };
  const next = applyTypeScale(system, scale);
  const size = next.definitions.find((entry) => entry.id === "size-xl");
  assert.equal(size.value, 28.13);
  assert.equal(size.responsive.mobile, 18.15);
  assert.equal(size.responsive.tablet, 23.04);
  assert.equal(system.definitions.find((entry) => entry.id === "size-md").value, 16);
  const restored = JSON.parse(JSON.stringify(next));
  assert.deepEqual(restored.typeScale, scale);
  assert.deepEqual(restored.definitions, next.definitions);
  assert.match(systemCss(restored, source.palettes), /@container wb-preview/);
});

test("responsive references and modifier aliases survive definition and recipe renames", () => {
  const system = createDesignSystem(source);
  system.definitions.find((entry) => entry.id === "size-xl").name = "display-size";
  system.definitions.find((entry) => entry.id === "type-weight-light").name = "weight-delicate";
  system.typography.find((entry) => entry.id === "title-xl").name = "editorial-title";
  const vars = systemVariables(system, source.palettes, false);
  assert.equal(vars["--editorial-title-size-mobile"], "var(--display-size-mobile)");
  assert.equal(vars["--title-xl-size-mobile"], "var(--editorial-title-size-mobile)");
  assert.equal(vars["--type-weight-light"], "var(--weight-delicate)");
  for (const [key, value] of Object.entries(vars)) {
    const target = /^var\((--[^)]+)\)$/.exec(value)?.[1];
    if (target) { assert.notEqual(key, target); assert.ok(target in vars, target); }
  }
});

test("invalid scale input cannot corrupt saved definitions", () => {
  const system = createDesignSystem(source);
  for (const base of [NaN, 0, 100, Infinity]) assert.strictEqual(applyTypeScale(system, { ...system.typeScale, mobile: { base, ratio: 1.2 } }), system);
  for (const ratio of [NaN, 0, 2, Infinity]) assert.strictEqual(applyTypeScale(system, { ...system.typeScale, mobile: { base: 16, ratio } }), system);
});

test("Interfere neutrals retain exact light, dark and alpha definitions", () => {
  const Color = require("colorjs.io").default;
  const system = adoptInterfereNeutrals(createDesignSystem(source));
  assert.equal(system.definitions.filter((entry) => entry.neutralScale).length, 48);
  const raw = (id) => system.definitions.find((entry) => entry.id === id).value;
  assert.deepEqual(new Color(raw("grey-light-1")).coords, [.988, .988, .988]);
  assert.deepEqual(new Color(raw("grey-dark-1")).coords, [.067, .067, .067]);
  assert.equal(new Color(raw("grey-light-a3")).alpha, .063);
  assert.equal(new Color(raw("grey-dark-a3")).alpha, .071);
  assert.equal(raw("neutral-page-dark"), "oklch(15% 0 0)");
  const colors = resolveColors(system, source.palettes, true);
  assert.equal(colors.background, raw("neutral-page-dark"));
  assert.equal(colors.secondary, raw("grey-dark-a3"));
  assert.equal(colors["bg-shell"], "#000");
});

test("appearance adoption is additive and leaves saved source directions untouched", () => {
  const original = createDesignSystem(source);
  original.colors.find((entry) => entry.id === "card").name = "reading-plane";
  const snapshot = JSON.stringify(original);
  const next = adoptInterfereNeutrals(original);
  assert.equal(JSON.stringify(original), snapshot);
  assert.equal(next.colors.find((entry) => entry.id === "card").name, "reading-plane");
  assert.deepEqual(next.typography, original.typography);
  for (const definition of original.definitions) assert.deepEqual(next.definitions.find((entry) => entry.id === definition.id), definition);
  assert.strictEqual(adoptInterfereNeutrals(next), next);
});

test("solid actions keep white labels and readable fixed fills in every brand family", () => {
  const system = adoptInterfereNeutrals(createDesignSystem(source));
  for (const purpose of ["brand", "negative"]) for (const family of foundations.physicalFamilies) {
    const next = assignSentiment(system, purpose, family);
    const stem = purpose === "brand" ? "primary" : "destructive";
    const light = resolveColors(next, source.palettes, false);
    const dark = resolveColors(next, source.palettes, true);
    assert.ok(foundations.sameColor(light[`${stem}Foreground`], "white"));
    assert.equal(light[`${stem}Foreground`], dark[`${stem}Foreground`]);
    for (const state of ["", "Hover", "Pressed"]) {
      assert.equal(light[stem + state], dark[stem + state]);
      assert.ok(foundations.contrastRatio(light[`${stem}Foreground`], light[stem + state]) >= 4.5, `${purpose} ${family} ${state}`);
    }
  }
});

test("static bindings and new aliases export without cycles after renaming", () => {
  const system = adoptInterfereNeutrals(createDesignSystem(source));
  const role = system.colors.find((entry) => entry.id === "primary");
  role.dark = "red-600";
  const light = resolveColors(system, source.palettes, false);
  assert.equal(resolveColors(system, source.palettes, true).primary, light.primary);
  system.definitions.find((entry) => entry.id === "white-static").name = "fixed-paper";
  system.colors.find((entry) => entry.id === "primaryHover").name = "hover-brand";
  for (const dark of [false, true]) {
    const vars = systemVariables(system, source.palettes, dark);
    assert.equal(vars["--text-on-brand"], "var(--fixed-paper)");
    assert.equal(vars["--primary-hover"], "var(--hover-brand)");
    for (const [key, value] of Object.entries(vars)) {
      const target = /^var\((--[^)]+)\)$/.exec(value)?.[1];
      if (target) { assert.notEqual(key, target); assert.ok(target in vars, target); }
    }
  }
});

test("concrete foundations preserve raw colors and use mode-independent grey names", () => {
  const original = adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source)));
  const next = adoptConcreteFoundations(original);
  for (const definition of original.definitions.filter((entry) => entry.kind === "color")) {
    assert.equal(next.definitions.find((entry) => entry.id === definition.id).value, definition.value);
  }
  for (const definition of next.definitions.filter(greyNaming.isActiveGrey)) assert.match(definition.name, /^grey-\d+$/);
  assert.equal(new Set(next.definitions.map((entry) => entry.name)).size, next.definitions.length);
  next.definitions.find((entry) => entry.id === "font-title").value = "My custom font";
  assert.equal(adoptConcreteFoundations(next).definitions.find((entry) => entry.id === "font-title").value, "My custom font");
});

test("solid surfaces follow the physical grey ramp and adaptive ink stays readable", () => {
  const system = adoptConcreteFoundations(adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source))));
  assert.deepEqual(system.definitions.filter(greyNaming.isActiveGrey).map(d => d.name), brand.colorSteps.map(step => "grey-" + step));
  for (const dark of [false, true]) {
    const colors = resolveColors(system, source.palettes, dark);
    for (const key of ["background", "card", "popover", "bg-shell"]) {
      for (const ink of ["foreground", "mutedForeground"]) {
        assert.ok(foundations.contrastRatio(colors[ink], colors[key]) >= 4.5, key + ink);
      }
    }
    assert.equal(colors.background, brand.starterPalettes.neutral[dark ? 1000 : 0]);
    assert.equal(systemVariables(system, source.palettes, dark)["--tabs-pressed"], "var(--bg-neutral-interactive-pressed)");
  }
  const stop = colorDefinition(system, "grey", 1000);
  stop.name = "ink-panel";
  stop.value = "#222131";
  assert.equal(resolveColors(system, source.palettes, true).card, stop.value);
  assert.match(systemCss(system, source.palettes), /--bg-neutral-normal:\s*var\(--ink-panel\)/);
  assert.match(systemCss(system, source.palettes), /--bg-surface:\s*var\(--bg-neutral-normal\)/);
});

test("a saved Lab direction shares three neutral fills across component consumers", () => {
  const saved = adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source)));
  saved.colorNamesVersion = 2;
  saved.colors.find(role => role.id === "surfaceInverse").name = "bg-inverse";
  saved.pattern = { ...patterns.defaultPattern, background: "popover" };
  const system = adoptConcreteFoundations(saved);
  const names = system.colors.map(role => role.name);
  for (const level of ["subtle", "normal", "strong"]) assert.ok(names.includes("bg-neutral-" + level));
  assert.ok(!names.some(name => /surface|overlay|group|tint|inverse/.test(name)));
  assert.equal(system.pattern.background, "background");
  for (const dark of [true, false]) {
    const colors = resolveColors(system, source.palettes, dark);
    assert.equal(colors.card, colors.background);
    assert.equal(colors.popover, colors.background);
    assert.equal(colors["bg-shell"], colors.muted);
    assert.ok(foundations.contrastRatio(colors.textInverse, colors.surfaceInverse) > 4.5);
  }
});

test("v3 drafts with retired neutral labels consolidate without losing a custom binding", () => {
  const saved = adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source)));
  saved.colorNamesVersion = 3;
  saved.greyNamingVersion = 2;
  for (const role of saved.colors) Object.assign(role, neutral.neutralBindings[role.id]);
  saved.colors.find(role => role.id === "popover").dark = "neutral-700";
  const next = adoptConcreteFoundations(saved);
  const restored = adoptConcreteFoundations(JSON.parse(JSON.stringify(next)));
  assert.equal(saved.colors.find(role => role.id === "popover").name, "bg-overlay");
  assert.ok(restored.colors.every(role => !/^(bg-surface|bg-neutral-group|bg-overlay|text-on-surface|text-on-overlay)/.test(role.name)));
  assert.equal(restored.colors.find(role => role.id === "popover").dark, "neutral-700");
  for (const dark of [false, true]) {
    const colors = resolveColors(restored, source.palettes, dark);
    assert.equal(colors["bg-shell"], colors.muted);
    assert.equal(colors["bg-sunken"], colors.muted);
    assert.equal(colors.card, colors.background);
  }
});

test("saved color names migrate once, retaining custom names, bindings and CSS references", () => {
  const saved = adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source)));
  for (const role of saved.colors) role.name = nomenclature.previousColorNames[role.id] ?? role.name;
  saved.colors.find(role => role.id === "card").name = "reading-panel";
  saved.colors.find(role => role.id === "popover").dark = "neutral-700";
  const next = adoptConcreteFoundations(saved);
  const menu = next.colors.find(role => role.id === "popover");
  assert.equal(menu.name, "custom-menu");
  assert.equal(menu.dark, "neutral-700");
  assert.equal(next.colors.find(role => role.id === "card").name, "reading-panel");
  assert.ok(next.colors.every(role => !Object.values(nomenclature.previousColorNames).includes(role.name)));
  assert.match(systemCss(next, source.palettes), /--custom-menu: var\(--grey-700\)/);
  menu.name = "menu-paper";
  assert.equal(systemVariables(next, source.palettes, true)["--bg-raised"], "var(--menu-paper)");
  assert.equal(adoptConcreteFoundations(next).colors.find(role => role.id === "popover").name, "menu-paper");
});

test("neutral migration respects custom sources and independent mode overrides", () => {
  const saved = adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source)));
  saved.greyNamingVersion = 1;
  colorDefinition(saved, "grey", 1000).name = "legacy-grey-1000";
  saved.definitions.find(d => d.id === "black-static").name = "grey-1000";
  saved.definitions.find(d => d.id === "neutral-page-dark").value = "#211133";
  saved.colors.find(c => c.id === "card").light = "brand-100";
  const next = adoptConcreteFoundations(saved);
  assert.equal(colorDefinition(next, "grey", 1000).name, "grey-1000");
  assert.equal(resolveColors(next, source.palettes, true).background, "#211133");
  assert.equal(next.colors.find(c => c.id === "card").light, "brand-100");
  assert.equal(next.colors.find(c => c.id === "card").dark, "neutral-950");
  assert.deepEqual(adoptConcreteFoundations(JSON.parse(JSON.stringify(next))), JSON.parse(JSON.stringify(next)));
});

test("saved Lab directions migrate selection and export the matching label", () => {
  const system = adoptConcreteFoundations(adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source))));
  const id = "bg-neutral-selected";
  system.colors.push({id, name:id, purpose:"neutral", light:"neutral-0", dark:"neutral-800"});
  system.tabsRecipe.selected = id;
  system.tabsRecipe.selectedLabel = "foreground";
  const restored = adoptConcreteFoundations(system);
  assert.ok(!restored.colors.some(role => role.id === id));
  for (const dark of [false, true]) {
    const vars = systemVariables(restored, source.palettes, dark);
    assert.equal(vars["--tabs-selected"], "var(--bg-neutral-strong)");
    assert.equal(vars["--tabs-selected-label"], "var(--text-on-neutral-strong)");
  }
});

test("tab recipes follow semantic renames and persist through JSON", () => {
  const system = adoptConcreteFoundations(adoptDesignDirection(adoptInterfereNeutrals(createDesignSystem(source))));
  system.colors.find((entry) => entry.id === "surfaceInverse").name = "bg-choice";
  const restored = JSON.parse(JSON.stringify(system));
  for (const dark of [false, true]) {
    const vars = systemVariables(restored, source.palettes, dark);
    assert.equal(vars["--tabs-selected"], "var(--bg-choice)");
    assert.equal(vars["--tabs-idle"], "transparent");
    assert.ok(vars["--bg-choice"]);
  }
  restored.tabsRecipe.selected = "primary";
  assert.equal(systemVariables(restored, source.palettes, false)["--tabs-selected"], "var(--bg-brand-strong)");
});

test("alpha contrast is measured after compositing and edits preserve opacity", () => {
  const Color = require("colorjs.io").default;
  const ratio = foundations.contrastRatio("rgb(0 0 0 / .5)", "white");
  assert.ok(ratio > 3.9 && ratio < 4.1);
  const control = foundations.compositeColor("color(display-p3 1 1 1 / .071)", "color(display-p3 .067 .067 .067)");
  assert.ok(Math.abs(new Color(control).coords[0] - .133243) < .0001);
  assert.equal(new Color(foundations.colorValueWithAlpha(.5, .1, 260, .071)).alpha, .071);
});
