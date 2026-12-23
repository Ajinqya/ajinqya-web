import { studio, wb } from "../scripts/workbench-design.mjs";
import drawings from "../src/lib/icon-paths.json" with { type: "json" };

// Resolve the same Graphite light direction and medium Button as ButtonRules.
export function captureStyles() {
  const direction = studio.workbenchDirection;
  const { changes } = direction;
  const { light } = studio.resolveDirection(direction).pair;
  const size = changes.button.sizes.md;
  const motion = changes.button.motion ?? wb.buttonMotion;
  const vars = wb.typeVariables(changes);
  const height = wb.controlHeight(changes, "md");
  function icon(name) {
    const paths = drawings[name];
    const width = paths[size.icon] ? size.icon : 20;
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
      width +
      " " +
      width +
      '"><path d="' +
      paths[width] +
      '" stroke="black" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.5" fill="none"/></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }
  return `
  * {box-sizing:border-box; font:${wb.textFont(size.text)};}
  button,aside {
    ${Object.entries(vars)
      .map(([k, v]) => k + ":" + v + ";")
      .join("")}
    --face:"Workbench Capture", ${vars["--face"]};
    pointer-events:auto; color:${light["--text-neutral-normal"]};
  }
  [hidden],span:empty {display:none!important}
  button { display:inline-flex; align-items:center; justify-content:center; gap:${size.gap}px;
    padding:0 ${size.padding}px; height:${height}px; border:0; border-radius:${size.radius}px;
    cursor:pointer; background:transparent; white-space:nowrap; transition:transform ${motion.duration}ms ease-out; }
  button:hover,button[aria-pressed=true] {background:${light["--overlay-hover"]}}
  button:active {transform:scale(${motion.press / 100});transition-duration:80ms}
  @media(prefers-reduced-motion:reduce){button:active{transform:none}}
  button:focus-visible {outline:2px solid ${light["--ring-focus"]};outline-offset:1px}
  #save,aside { position:absolute; box-shadow:0 0 0 1px #80808040,0 3px 12px #0002; }
  #save,#done { background:${light["--bg-inverted-strong"]}; color:${light["--text-inverted-strong"]} }
  #save {box-shadow:0 0 0 1px #ffffff80,0 2px 8px #0003}
  #save:hover,#done:hover {background:color-mix(in srgb,${light["--bg-inverted-strong"]},white 12%)}
  #save::before { content:""; width:${size.icon}px;height:${size.icon}px;background:currentColor;mask:${icon("bookmark")} center/contain no-repeat; }
  #save[data-saved=true]::before {mask-image:${icon("check")}}
  aside { bottom:20px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);
    padding:8px; background:${light["--bg-neutral"]}; }
  section { display:flex; flex-wrap:wrap; align-items:center; gap:4px; }
  span {padding:0 6px; margin-right:auto}
  textarea { display:block;width:100%;min-width:min(324px,75vw);background:transparent;color:inherit;
    font:${wb.textFont(changes.composerText.input)};resize:none;padding:8px; border:1px solid ${light["--border-neutral-subtle"]};margin-bottom:8px}
  textarea:focus {outline:none;border-color:${light["--text-neutral-subtle"]}}
  @media(forced-colors:active){textarea:focus{outline:1px solid Highlight}}
  textarea::placeholder {color:${light["--text-neutral-subtle"]}}
  #close {width:${height}px;font-size:18px}
  #taste[aria-pressed=true] { background:${light["--bg-neutral-strong"]} }
  `;
}
