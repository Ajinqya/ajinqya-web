import { useId, type ReactNode } from "react";
import { drawing } from "@/lib/icon-drawings";
import type { BrowserPreview, PanelPreview, Preview } from "@/lib/changelog";
import {
  accent, ink, paper, tint, Archive, Bin, Blocks, Controls, Easel, Graph, Masonry, Memory,
  Menu, Outline, Page, Person, Photograph, Portrait, Post, Press, Profile, Routing, Ruler,
  SharedTheme, Swatches, Tag, Taste,
} from "./feature-objects";
import s from "./workspace.module.css";

function Sheets({ hatch }: { hatch: string }) {
  return (
    <>
      <path d="M36 28V67M144 35V73M96 65V102" strokeDasharray="2 3" opacity=".48" />
      <path d="M30 68 83 39 151 75 98 104Z" stroke="none" fill={hatch} />
      {[30, 15, 0].map(offset => (
        <g key={offset} transform={`translate(0 ${offset})`} data-move={offset === 0 ? "lift" : undefined}>
          <path d="M36 32v3l60 32 48-26v-3" fill={tint} />
          <path d="M36 32 84 6 144 38 96 64Z" fill={paper} />
          <path d="M96 64v3" />
          {offset === 0 && (
            <g transform="matrix(1 .533 -1 .542 84 6)">
              <path d="M0 9H60" opacity=".45" />
              <path d="M5 4.5h1m3 0h1m3 0h1" strokeWidth="2" />
              <path d="M44 0h9v17l-4.5-3.5L44 17Z" fill={accent} />
              <path d="M10 16v24" />
              {[16, 27, 38].map((y, i) => (
                <g key={y} transform={`translate(10 ${y})`}>
                  <rect x="-2" y="-2" width="4" height="4" fill={i ? paper : accent} />
                  <path d={i === 1 ? "M7 -1h23" : "M7 -1h16"} strokeWidth="1.8" />
                  <path d={i === 0 ? "M7 3h25" : "M7 3h34"} opacity=".45" />
                </g>
              ))}
            </g>
          )}
        </g>
      ))}
    </>
  );
}

function AvatarHead({ hatch }: { hatch: string }) {
  return (
    <>
      <path d="M40 77 94 48 140 73 86 102Z" fill={hatch} stroke="none" />
      <path d="M60 78v-8l35-19 28 15v8L88 93Z" fill={paper} />
      <path d="M60 70 88 85l35-19M88 85v8" />
      <path d="M61 36 99 16l27 14v33L88 84 61 69Z" fill={paper} />
      <path d="M61 36 88 51v33L61 69Z" fill={tint} />
      <path d="M61 36 88 51v33L61 69Z" fill={hatch} />
      <path d="M55 27 98 4l32 17v12l-12 6v-5l-8 4v5l-13 7v-4l-8 4v11l-8-4v-6l-9-5v12l-17-9Z" fill={ink} />
      <path d="M55 27 87 44l43-23L98 4Z" fill={tint} />
      <path d="M62 27 98 8m-24 25 35-19m-29 22 16-9" opacity=".4" />
      <path d="M67 50v10l8 4 5-3V51l-8-4Z" fill={paper} />
      <path d="M67 50 75 54v10m0-10 5-3" />
      <g transform="matrix(1 -.54 0 1 88 52)">
        <g data-move="glasses">
          <path d="M-10 -5 3 3M18 7h6" strokeWidth="2" />
          {[2, 23].map(x => (
            <g key={x} transform={`translate(${x} 1)`}>
              <rect width="16" height="13" rx="3" fill={accent} strokeWidth="1.3" />
              <rect x="3" y="3" width="10" height="7" rx="1" fill={paper} />
              <path d="M9 5v3" strokeWidth="2" />
            </g>
          ))}
        </g>
        <path d="M15 22q6 6 12 0" strokeWidth="1.6" />
      </g>
      <path d="M41 23v-8h8m87 0h8v8M41 76v8h8m87 0h8v-8" opacity=".55" />
    </>
  );
}

function Speaker({ hatch }: { hatch: string }) {
  return (
    <>
      <path d="M41 83 95 54 137 77 83 106Z" fill={hatch} stroke="none" />
      <path d="M51 30 97 5 125 20 79 45Z" fill={paper} />
      <path d="M51 30 79 45v54L51 84Z" fill={tint} />
      <path d="M51 30 79 45v54L51 84Z" fill={hatch} />
      <path d="M58 40v13m4-11v13m4-11v13m4-11v13" />
      <g transform="matrix(1 -.54 0 1 79 45)">
        <rect width="46" height="54" fill={paper} />
        <circle cx="23" cy="31" r="17" fill={accent} />
        <circle cx="23" cy="31" r="13" fill={paper} />
        <circle data-move="pulse" cx="23" cy="31" r="6" fill={ink} />
        <path d="M14 8h18" strokeDasharray="1 3" strokeWidth="2.5" />
        <path d="M4 4h.1M42 4h.1M4 50h.1M42 50h.1" strokeWidth="2" />
      </g>
      <path d="M75 24v4a7 4 0 0 0 14 0v-4" fill={tint} />
      <ellipse cx="82" cy="24" rx="7" ry="4" fill={paper} />
      <path d="m82 24 4 2" />
      <path d="m96 18 6-3m-2 5 6-3" strokeWidth="2" />
      <path data-move="wave" d="M134 45q9 5 6 17m0-24q15 9 8 27m-2-34q21 12 10 37" strokeWidth="1.5" />
    </>
  );
}

export function FeaturePreview({ preview = "sheets" }: { preview?: Preview }) {
  const id = useId();
  return (
    <svg data-preview-art={preview} viewBox="0 0 180 108" aria-hidden="true" className={s.featurePreview}
      fill="none" stroke={ink} strokeWidth=".95" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="5" height="2.7">
          <path d="M0 2.7 5 0" strokeWidth=".55" opacity=".65" />
        </pattern>
      </defs>
      <path opacity=".12" strokeWidth=".7"
        d="M0 44 118 108M0 12 178 108M38 0 180 77M102 0 180 42M0 70 130 0M0 37 68 0M0 104 180 7M60 108 180 43M124 108 180 78" />
      <Drawing preview={preview} hatch={`url(#${id})`} />
    </svg>
  );
}

// An 84 × 54 face shared by the upright instruments and browser windows.
function Panel({ hatch, children }: {
  hatch: string; children: ReactNode;
}) {
  return (
    <>
      <path d="M29 83 124 49 153 65 60 100Z" fill={hatch} stroke="none" />
      <path d="M39 29 123 3l10 6-84 26Z" fill={tint} />
      <path d="M39 29 49 35v54L39 83Z" fill={hatch} />
      <g transform="matrix(1 -.31 0 1 49 35)">
        <rect width="84" height="54" fill={paper} />
        {children}
      </g>
    </>
  );
}

function Waveform() {
  return (
    <g strokeWidth="2.6">
      {[3, 8, 5, 13, 9, 18, 7, 4, 12, 15, 6, 10, 3].map((height, i) => (
        <path key={i} d={`M${i * 4} ${-height}v${height * 2}`}
          stroke={i < 7 ? accent : ink} />
      ))}
    </g>
  );
}

function Meter() {
  return (
    <>
      <path d="M11 38A32 32 0 0 1 73 38" strokeWidth="5" stroke={tint} />
      {Array.from({ length: 13 }, (_, i) => (
        <path key={i} d="M42 10v5" transform={`rotate(${12 * (i - 6)} 42 43)`} />
      ))}
      <g data-move="needle">
        <path d="M42 43 36 14" stroke={accent} strokeWidth="2.5" />
      </g>
      <circle cx="42" cy="43" r="4" fill={accent} />
    </>
  );
}

function Message({ second = false }: { second?: boolean }) {
  return (
    <g>
      <path d={second ? "M0 0H65V28H52V38L40 28H0Z" : "M0 0H65V28H24L12 38V28H0Z"}
        fill={second ? tint : paper} />
      <circle cx="11" cy="14" r="5" fill={accent} />
      <path d="M23 10H54M23 17H43" strokeWidth="2" />
    </g>
  );
}

function Messages({ preview }: { preview: Preview }) {
  return (
    <g transform="matrix(1 -.32 0 1 34 41)">
      <Message />
      <g transform="translate(41 31)">
        <g data-move="lift">
          {preview === "reply" ? <Message second /> : (
            <>
              <path d="M0 0H65V28H52V38L40 28H0Z" fill={paper} />
              {preview === "ask"
                ? <path d="M32 4Q33 14 44 14Q33 15 32 24Q31 15 21 14Q31 13 32 4Z" fill={accent} />
                : <g transform="translate(14 14) scale(.78 .5)"><Waveform /></g>}
            </>
          )}
        </g>
      </g>
      {preview === "ask" && <path d="M80 5q0-8 8-8t8 7q0 4-8 8v4m0 6v1" strokeWidth="3" />}
    </g>
  );
}

function Microphone({ hatch }: { hatch: string }) {
  return (
    <>
      <ellipse cx="93" cy="91" rx="34" ry="11" fill={hatch} stroke="none" />
      <path d="M67 86v4a23 9 0 0 0 46 0v-4" fill={tint} />
      <ellipse cx="90" cy="86" rx="23" ry="9" fill={paper} />
      <path d="M87 68v18q3 3 6 0V68" fill={tint} />
      <path d="M67 39v8a23 23 0 0 0 46 0v-8" strokeWidth="3" />
      <rect x="73" y="8" width="34" height="55" rx="17" fill={paper} />
      <path d="M75 25h30M74 31h32M74 37h32M75 43h30" />
      <circle data-move="pulse" cx="90" cy="53" r="3" fill={accent} />
      <path data-move="wave" d="M120 18q9 9 0 18m7-25q15 16 0 32" strokeWidth="2" />
    </>
  );
}

function Keys({ hatch }: { hatch: string }) {
  return (
    <>
      <path fill={hatch} stroke="none" d="M20 62 112 14 161 42 68 94Z" />
      {[2, 1, 0].map(i => (
        <g key={i} transform={`translate(${23 + i * 33} ${48 - i * 18})`}>
          <g data-move={i === 1 ? "press" : undefined}>
            <path d="M0 16 29 0l30 16v10L30 42 0 26Z" fill={paper} />
            <path d="M0 16 30 32v10L0 26Z" fill={tint} />
            <path d="M0 16 29 0l30 16-29 16Z" fill={i === 1 ? accent : paper} />
            <g transform="matrix(1 -.54 1 .54 29 16)" strokeWidth="1.6">
              {i === 1
                ? <path d="M0 7V-7m-6 6 6-6 6 6" stroke={paper} />
                : <path d={i ? "M-7 0H7M1-6l6 6-6 6" : "M7 0H-7m6-6-6 6 6 6"} />}
            </g>
          </g>
        </g>
      ))}
    </>
  );
}

function Folder({ hatch, share }: { hatch: string; share: boolean }) {
  return (
    <>
      <path d="M27 86 115 48 152 64 59 104Z" stroke="none" fill={hatch} />
      <g transform="matrix(1 -.43 0 .86 37 42)">
        <path d="M0 0H30l7 8H81V58H0Z" fill={tint} />
        <g data-move="lift">
          <rect x="7" y="12" width="70" height="45" fill={paper} />
          <rect x="13" y="18" width="69" height="42" fill={paper} />
          <path d="M19 23h23" />
        </g>
        <path d="M0 58 12 70H95L106 28H22L12 70" fill={paper} />
        <path d="M0 58 22 28 12 70Z" fill={tint} />
        {share ? (
          <g data-move="slide">
            <path d="M45 47 59 36v7q16 0 19 17-6-10-19-9v7Z" fill={accent} />
          </g>
        ) : <path d="M41 40H47V58H41ZM51 40h5v18h-5zm10 1 5-1 4 17-5 1Z" fill={accent} />}
      </g>
    </>
  );
}

function Vinyl({ hatch }: { hatch: string }) {
  return (
    <>
      <path d="M25 78 113 38 154 60 66 103Z" fill={hatch} stroke="none" />
      <g transform="matrix(1 -.37 0 1 33 36)">
        <g data-move="slide">
          <circle cx="76" cy="44" r="34" fill={ink} />
          {[21, 25, 29].map(r => <circle key={r} cx="76" cy="44" r={r} stroke={paper} opacity=".45" />)}
          <circle cx="76" cy="44" r="12" fill={accent} />
          <circle cx="76" cy="44" r="3" fill={paper} />
        </g>
        <path d="M0 0H64V64H0Z" fill={paper} />
        <path d="M0 64l6 5h64V5l-6-5v64Z" fill={tint} />
        <path d="M9 11h29M9 16h16" strokeWidth="2" />
        <path d="M8 54 27 29l10 14 8-8 12 19Z" fill={hatch} />
        <circle cx="46" cy="21" r="7" fill={accent} />
      </g>
    </>
  );
}

function Cards({ preview }: { preview: Preview }) {
  return (
    <g transform="matrix(1 -.32 0 1 37 42)">
      {[0, 1, 2].map(i => (
        <g key={i} transform={`translate(${i * 13} ${i * 10})`}>
          <g data-move={i === 2 ? "lift" : undefined}>
            <rect width="78" height="48" fill={paper} />
            <path d="M0 48 4 52H82V4L78 0V48Z" fill={tint} />
            {preview === "carousel" ? (
              <>
                <path d="M8 36 27 12 39 27 49 19 69 36Z" fill={tint} />
                <circle cx="59" cy="12" r="6" fill={accent} />
                <path d="M33 42h12" strokeDasharray="1 4" strokeWidth="2" />
              </>
            ) : (
              <>
                <path d="M24 14h28M24 21h38M24 27h22" strokeWidth="2" />
                <circle cx="13" cy="17" r="6" fill={accent} />
                <path d="M2 45h48" stroke={accent} strokeWidth="3" />
                {preview === "pause" && (
                  <g data-move="slide">
                    <circle cx="67" cy="40" r="14" fill={accent} />
                    <path d="M64 35v10m6-10v10" stroke={paper} strokeWidth="3" />
                  </g>
                )}
              </>
            )}
          </g>
        </g>
      ))}
    </g>
  );
}

function Palette({ hatch }: { hatch: string }) {
  return (
    <g transform="translate(69 85)">
      <path d="M-35 2 42-40 85-13 8 19Z" fill={hatch} stroke="none" />
      {[-27, 2, 31, 60].map((angle, i) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <g data-move={i === 0 ? "hinge" : undefined}>
            <rect x="-12" y="-75" width="24" height="84" rx="4" fill={paper} />
            {[0, 1, 2, 3].map(j => (
              <rect key={j} x="-9" y={-71 + j * 15} width="18" height="13"
                stroke="none" fill={i === 2 ? accent : ink} opacity={.95 - j * .22} />
            ))}
          </g>
        </g>
      ))}
      <circle r="3" fill={ink} />
    </g>
  );
}

function Phone({ hatch, preview }: { hatch: string; preview: Preview }) {
  return (
    <>
      <path fill={hatch} stroke="none" d="M38 81 96 52 141 77 86 105Z" />
      <g transform="matrix(1 -.44 0 1 66 29)">
        <rect x="-7" y="-6" width="50" height="78" rx="6" fill={tint} />
        <rect width="50" height="78" rx="6" fill={paper} />
        <path d="M20 6h10M17 72h16" strokeWidth="2" />
        {preview === "phone" ? (
          <>
            <g transform="translate(0 18) scale(.59 .75)"><Meter /></g>
            <path d="M14 61h22" strokeDasharray="1 3" strokeWidth="2" />
          </>
        ) : preview === "keyboard" ? (
          <>
            <path d="M6 15h31v14H17l-6 5v-5H6Z" fill={tint} />
            <path d="M11 22h19" />
            <path d="M7 39H30" strokeWidth="1.8" />
            <path d="m34 34 11 5-11 5 2-5Z" fill={accent} />
            <g data-move="press">
              <rect x="-8" y="46" width="66" height="23" rx="2" fill={paper} />
              <path d="M-2 51H53M-2 57H53" strokeWidth="3" strokeDasharray="2 5" />
              <path d="M12 64h26" stroke={accent} strokeWidth="4" />
            </g>
          </>
        ) : preview === "taste-share" ? (
          <>
            <g transform="translate(6 14) scale(.8)"><Photograph /></g>
            <path d="M7 51h34M7 57h20" />
            <g data-move="lift">
              <path d="M28 39H75V69H28Z" fill={paper} />
              <path d="M51 64 40 53C33 44 47 40 51 49 55 40 69 44 62 53Z" fill={accent} />
            </g>
          </>
        ) : (
          <>
            <path d="M9 32v-9h8m16 0h8v9M9 43v17h32V43" strokeWidth="2" />
            <g data-move="lift">
              <path d="M25 12 37 26H29V48H21V26H13Z" fill={accent} />
            </g>
            <path d="M34 54h24q9 0 9-8V34m-6 6 6-6 6 6" strokeWidth="2" />
          </>
        )}
      </g>
    </>
  );
}

function ConsoleFace({ preview }: { preview: PanelPreview }) {
  switch (preview) {
    case "keyboard-focus": return (
      <>
        <path d="M7 10h36M7 16h23" strokeWidth="2" />
        <rect x="7" y="28" width="28" height="14" fill={tint} />
        <rect x="49" y="28" width="28" height="14" fill={accent} />
        <path d="M14 35h14" strokeWidth="2" />
        <path d="M56 35h14" stroke={paper} strokeWidth="2" />
        <rect x="45" y="24" width="36" height="22" stroke={accent} strokeWidth="2" data-move="pulse" />
      </>
    );
    case "title": return (
      <>
        <path d="M8 12h41m7 0h.1m5 0h.1m5 0h.1" strokeWidth="3" />
        <path d="M8 38h66M8 44h38" />
        <g data-move="lift">
          <path d="M-9 19H93V34H-9Z" fill={paper} />
          <path d="M0 26h41m6 0h15m6 0h15" stroke={accent} strokeWidth="3.5" />
        </g>
      </>
    );
    case "back": return (
      <>
        <path d="M0 22H84M9 32h41M9 39h63M9 45h51" />
        <rect x="5" y="5" width="42" height="12" fill={tint} />
        <path d="M20 11h21M62 11h14" strokeWidth="2" />
        <g data-move="lift">
          <path d="M-6 14-23 29l17 15v-9h12q12 0 17 11-1-22-22-22h-7Z" fill={accent} />
        </g>
      </>
    );
    case "leading": return (
      <>
        <path d="M0 9h84M0 43h84" strokeDasharray="2 3" />
        <path d="M12 9h37v9h-5v-4H34v24h5v5H22v-5h5V14H17v4h-5Z" fill={ink} />
        <g data-move="slide">
          <path d="M65 9v34m-6-27 6-7 6 7m-12 20 6 7 6-7" stroke={accent} strokeWidth="3" />
        </g>
      </>
    );
    case "caret": return (
      <>
        <path d="M18 9h53M18 17h42M18 27h32M18 37h49M18 45h32" strokeWidth="2" />
        <path d="M9 9h.1M9 27h.1M9 37h.1" strokeWidth="4" />
        <path d="M47 20h16v14H47Z" fill={paper} stroke="none" />
        <g data-move="slide">
          <path d="M50 17h12m-6 0v20m-6 0h12" stroke={accent} strokeWidth="3" />
        </g>
        <path d="M78 7v40" strokeWidth="2" opacity=".25" />
        <path d="M78 20v11" strokeWidth="2" />
      </>
    );
    case "undo": return (
      <>
        <path d="M7 12h22M7 19h16M7 43h25" />
        <g transform="translate(30 7)"><Photograph /></g>
        <g data-move="turn">
          <path d="M20 23C52 16 59 51 20 57v-8q32-9 0-16v9L4 30l16-16Z" fill={accent} />
        </g>
      </>
    );
    case "button": return (
      <>
        <path d="M7 8h42M7 14h65M7 20h55M7 26h47" />
        <path d="M6 34H37M6 44H27" strokeWidth="2" />
        <g data-move="slide">
          <rect x="42" y="33" width="37" height="15" fill={accent} />
          <path d="M48 40h24" stroke={paper} strokeWidth="2.5" />
        </g>
        <path d="M34 61h56m-6-5 6 5-6 5m-44 0-6-5 6-5" />
      </>
    );
    case "account": return (
      <>
        <path d="M32 0v54M0 37h32M8 8h16M8 15h11M8 22h16M41 10h26M41 17h34" />
        <g data-move="lift">
          <path d="M-14 32H36V57H-14Z" fill={paper} />
          <g transform="translate(-1 44) scale(.72)"><Person /></g>
          <path d="M13 41h17M13 47h10" strokeWidth="2" />
        </g>
        <path d="M63 24v18a7 7 0 0 1-14 0V29a4 4 0 0 1 8 0v11"
          stroke={accent} strokeWidth="2.5" />
      </>
    );
    case "tab-title": return (
      <>
        <path d="M0 12H84M44 12l3-9h25l4 9M8 23h32M8 31h65M8 38h55M8 45h60" />
        <g data-move="lift">
          <path d="M-6 11V-7H46L50 11Z" fill={paper} />
          <rect x="0" y="-2" width="8" height="8" fill={accent} />
          <path d="M13 2h22m4-2 4 4m0-4-4 4" strokeWidth="1.8" />
        </g>
      </>
    );
    case "layout": return (
      <>
        <path d="M21 0v54M63 0v54M0 10h84M5 17h9M5 23h12M68 17h11M68 23h8" />
        <rect x="26" y="16" width="32" height="31" fill={tint} />
        <path d="M31 24h22M31 30h14M31 36h18" />
        <g data-move="slide">
          <path d="M23 59H61m-5-5 5 5-5 5m-28 0-5-5 5-5" stroke={accent} strokeWidth="2" />
        </g>
      </>
    );
    case "underline": return (
      <>
        <path d="M9 12h56M9 20h41M9 32h11M60 32h14M9 45h26" strokeWidth="2" />
        <path d="M26 32h28" strokeWidth="3" />
        <path d="M25 37h30" stroke={accent} strokeWidth="2.5" />
        <path data-move="lift" d="M41 31 65 44l-10 2 6 11-6 3-6-11-8 7Z" fill={accent} />
      </>
    );
    case "scale": return (
      <>
        <rect width="84" height="54" fill={ink} />
        <path d="M8 40V13h6v10h13V13h6v27h-6V28H14v12Zm31-17h5v17h-5Z" fill={paper} />
        <circle cx="41.5" cy="16" r="3.5" fill={accent} data-move="lift" />
        <path d="M53 28h22M53 34h18M53 40h12" stroke={paper} />
        <path d="M5 44h74" stroke={paper} strokeDasharray="2 3" />
      </>
    );
    case "tuner": return <Meter />;
    case "sliders": return (
      <>
        {[14, 27, 40].map((y, i) => (
          <g key={y} transform={`translate(10 ${y})`}>
            <path d="M0 0H64" strokeWidth="2" />
            <circle cx={[18, 44, 28][i]} cy="0" r="5" fill={i === 1 ? accent : paper}
              data-move={i === 1 ? "slide" : undefined} />
          </g>
        ))}
      </>
    );
    case "contrast":
    case "theme": return (
      <>
        <path d="M42 0H84V54H42Z" fill={ink} />
        <g data-move="turn">
          <circle cx="42" cy="27" r="18" fill={paper} />
          <path d="M42 9A18 18 0 0 0 42 45Z" fill={accent} />
          {preview === "theme" && <path d="M42 9C26 29 58 25 42 45A18 18 0 0 1 42 9Z" fill={ink} />}
        </g>
        {preview === "contrast" && <path d="M6 8h12M6 13h8M6 18h11M6 23h6" />}
        <path d="M68 43h10m-5-5v10" stroke={paper} />
      </>
    );
    case "type": return (
      <>
        <path d="M7 42h70M7 11h70" strokeDasharray="2 3" />
        <path d="M13 42 25 11h6l12 31h-7l-3-8H22l-3 8ZM24 29h8l-4-11Z" fillRule="evenodd" fill={accent} />
        <path d="M51 24q19-8 19 4v14m0-12q-21-1-19 8 4 10 19-2" strokeWidth="3" />
        <path data-move="slide" d="M74 16h6m-3 0v26m-3 0h6" />
      </>
    );
    case "tracks": return (
      <>
        <path d="M0 27H84" />
        {[14, 40].map((y, i) => (
          <g key={y} transform={`translate(22 ${y}) scale(1.12 .54)`}>
            <circle cx="-12" r="5" fill={i ? ink : accent} />
            <Waveform />
          </g>
        ))}
        <path data-move="slide" d="M48 3h8l-4 5v43V8Z" fill={ink} />
      </>
    );
    case "recorder": return (
      <>
        <rect x="6" y="11" width="72" height="32" rx="16" fill={tint} />
        <circle cx="21" cy="27" r="7" fill={accent} data-move="pulse" />
        <g transform="translate(36 27) scale(.68 .56)"><Waveform /></g>
      </>
    );
    case "alert": return (
      <>
        <g transform="translate(8 26) scale(.87 .8)"><Waveform /></g>
        <g data-move="lift">
          <path d="M64 10 80 42H48Z" fill={accent} />
          <path d="M64 22v9m0 5v.1" stroke={paper} strokeWidth="3" />
        </g>
      </>
    );
    case "transcript": return (
      <>
        <g transform="translate(18 16) scale(1 .55)"><Waveform /></g>
        <path d="M9 33H74M9 40H52" strokeWidth="2" />
        <rect x="55" y="38" width="14" height="4" fill={accent} data-move="slide" />
      </>
    );
    default: return <BrowserFace preview={preview} />;
  }
}

function BrowserFace({ preview }: { preview: BrowserPreview }) {
  return (
    <>
      <path d="M0 10H84M5 5h1m3 0h1m3 0h1" />
      {preview === "navigation" ? (
        <>
          <path d="M30 10v44M6 18h14M6 38h17M6 45h10M38 21h37M38 28h24" />
          <rect x="4" y="24" width="20" height="7" data-move="slide" fill={accent} />
          <rect x="38" y="35" width="36" height="12" fill={tint} />
        </>
      ) : preview === "resize" ? (
        <>
          <path d="M6 18h14M6 25h10M6 39h10M6 46h14M55 18h21M55 25h14M55 44h21" strokeWidth="1.6" />
          <g data-move="slide">
            <path d="M33 10v44" strokeWidth="2" />
            <path d="M17 32l8-8v5h16v-5l8 8-8 8v-5H25v5Z" fill={accent} />
          </g>
        </>
      ) : preview === "compare" ? (
        <>
          <rect x="7" y="17" width="32" height="30" fill={tint} />
          <path d="M46 18h30M46 25h24M46 32h16" />
          <g data-move="lift">
            <rect x="56" y="39" width="31" height="22" fill={paper} />
            <rect x="62" y="33" width="31" height="22" fill={accent} />
            <path d="M72 44l4 4 7-8" stroke={paper} strokeWidth="2" />
          </g>
        </>
      ) : preview === "tabs" ? (
        <>
          <path d="M8 18H22M30 18H45M55 18H70M0 24H84" />
          <rect x="28" y="22" width="20" height="3" data-move="slide" fill={accent} />
          <path d="M9 32h58M9 39h33M9 46h40" strokeWidth="2" opacity=".5" />
        </>
      ) : preview === "homepage" || preview === "footer" ? (
        <>
          <path d="M9 19h30M9 25h19M9 31h34M0 40H84" />
          <g data-move={preview === "homepage" ? "lift" : undefined}>
            <path d="M49 34 60 18l7 10 4-5 7 11Z" fill={preview === "homepage" ? accent : tint} />
            <circle cx="73" cy="17" r="3" />
          </g>
          <g data-move={preview === "footer" ? "slide" : undefined}>
            <rect x="8" y="44" width="18" height="5" fill={accent} />
            <path d="M55 47h6m4 0h6" />
          </g>
        </>
      ) : (
        <>
          <rect x="7" y="19" width="70" height="24" fill={paper} />
          <path d="M13 28h23M13 34h18" strokeWidth="2" />
          {preview === "cursor" ? (
            <path data-move="slide" d="M42 22h9m-4.5 0v17M42 39h9" stroke={accent} strokeWidth="2" />
          ) : preview === "erase" ? (
            <g data-move="slide">
              <path d="M39 32 48 22h23v20H48Z" fill={accent} />
              <path d="m53 28 8 8m0-8-8 8" stroke={paper} strokeWidth="2" />
            </g>
          ) : (
            <path data-move="lift" d="M52 29 76 45l-10 2 5 10-6 3-5-11-8 7Z" fill={accent} />
          )}
        </>
      )}
    </>
  );
}

function Drawing({ preview, hatch }: { preview: Preview; hatch: string }) {
  switch (preview) {
    case "daily-plan": return (
      <Panel hatch={hatch}>
        <path d="M5 7H30M0 14H84M0 39H84M17 46H51" />
        <rect x="5" y="20" width="7" height="7" fill={paper} />
        <path d="M17 23H53M17 31H39" strokeWidth="2" />
        <rect x="59" y="20" width="19" height="12" fill={accent} />
      </Panel>
    );
    case "calendars": return (
      <Panel hatch={hatch}>
        <path d="M0 10H84M42 0V54M6 5H21M48 5H65" />
        <rect x="5" y="14" width="32" height="8" fill={tint} />
        <rect x="47" y="40" width="32" height="9" fill={tint} />
        <rect x="5" y="27" width="74" height="8" fill={accent} data-move="slide" />
      </Panel>
    );
    case "today": return (
      <Panel hatch={hatch}>
        <path d="M0 10H84M6 5H26" />
        {[16, 29, 42].map((y, i) => (
          <g key={y} transform={`translate(7 ${y})`}>
            <rect width="7" height="7" fill={i === 0 ? accent : paper} />
            <path d={i === 1 ? "M13 3H67" : "M13 3H51"} strokeWidth="2" />
          </g>
        ))}
      </Panel>
    );
    case "conversation": return (
      <Panel hatch={hatch}>
        <rect x="5" y="5" width="74" height="13" fill={tint} />
        <path d={drawing("Search", 20).path} transform="translate(7 6) scale(.55)" strokeWidth="2" />
        <path d="M22 12H52M9 27H61M9 34H71M9 41H47" strokeWidth="1.8" />
        <rect x="61" y="5" width="18" height="13" fill={accent} />
      </Panel>
    );
    case "threads": return (
      <Panel hatch={hatch}>
        <g transform="translate(5 4) scale(.56)"><Message /></g>
        <path d="M12 28V37H34" strokeDasharray="2 2" />
        <g transform="translate(40 26) scale(.59)"><Message second /></g>
      </Panel>
    );
    case "sidebar-icons": return (
      <Panel hatch={hatch}>
        <path d="M54 0V54M61 11H76M61 17H71M61 23H75" opacity=".5" />
        <rect x="3" y="36" width="48" height="16" rx="3" fill={tint} stroke="none" data-move="lift" />
        {(["Home", "Stream", "tongue"] as const).map((name, i) => (
          <g key={name} transform={`translate(5 ${3 + i * 17})`}>
            <path d={drawing(name, 20).path} transform="scale(.7)" strokeWidth="1.7" />
            <path d={i === 1 ? "M18 7H40" : "M18 7H35"} stroke={i === 2 ? accent : ink} strokeWidth="2" />
          </g>
        ))}
      </Panel>
    );
    case "usage-guide": return (
      <Panel hatch={hatch}>
        <path d="M8 9H37" strokeWidth="3" />
        <path d="M8 15H71" opacity=".35" />
        {[21, 37].map((y, index) => (
          <g key={y} transform={`translate(8 ${y})`}>
            <rect width="22" height="10" rx="2" fill={index ? paper : accent} />
            <path d="M6 5H16" stroke={index ? ink : paper} />
            <path d="M28 3H62M28 8H50" opacity=".65" />
          </g>
        ))}
      </Panel>
    );
    case "icon-family": return (
      <g transform="translate(19 42) skewY(-13)">
        {(["house", "speech-bubble", "tongue"] as const).map((name, i) => (
          <g key={name} transform={`translate(${i * 50} 0)`}>
            <rect x="5" y="7" width="42" height="54" fill={hatch} stroke="none" />
            <g data-move={i === 2 ? "lift" : undefined}>
              <rect width="42" height="54" rx="3" fill={paper} />
              <path d="M0 9H42M0 45H42M7 0V54M35 0V54" opacity=".25" strokeDasharray="2 2" />
              <path d={drawing(name, 20).path} transform="translate(5 11) scale(1.6)" stroke={i === 2 ? accent : ink} />
            </g>
          </g>
        ))}
      </g>
    );
    case "tuner-waveform": return (
      <Panel hatch={hatch}>
        <path d="M8 32H22M62 32H76M0 10H84M6 5H8M12 5H14M18 5H20" />
        <g transform="translate(22 12) scale(2)">
          <path data-move="lift" stroke={accent} d={drawing("waveform", 20).path} />
        </g>
      </Panel>
    );
    case "slash":
    case "block-menu": return <Menu slash={preview === "slash"} />;
    case "portrait":
    case "avatar-grid": return <Portrait grid={preview === "avatar-grid"} />;
    case "swatches": return <Swatches hatch={hatch} />;
    case "shared-theme": return <SharedTheme />;
    case "controls": return <Controls />;
    case "taste": return <Taste hatch={hatch} />;
    case "archive": return <Archive hatch={hatch} />;
    case "outline": return <Outline hatch={hatch} />;
    case "masonry": return <Masonry hatch={hatch} />;
    case "taste-preview": return (
      <Panel hatch={hatch}>
        <path d="M7 14h16M7 22h11M7 30h19" opacity=".5" />
        <path d="M15 40h23m-6-6 6 6-6 6" stroke={accent} strokeWidth="2" />
        <g data-move="lift">
          <g transform="translate(43 5) scale(.78)"><Photograph /></g>
          <path d="M43 40h34M43 46h21" strokeWidth="2" />
        </g>
      </Panel>
    );
    case "chrome-capture": return (
      <Panel hatch={hatch}>
        <path d="M0 10H84M5 5h1m3 0h1m3 0h1M48 21h27M48 28h19M48 35h23" />
        <g transform="translate(6 17) scale(.74)"><Photograph /></g>
        <g transform="translate(54 28)">
          <g data-move="lift">
            <rect width="24" height="24" fill={accent} />
            <path d={drawing("bookmark", 20).path} transform="translate(2 2)" stroke={paper} strokeWidth="1.6" />
          </g>
        </g>
      </Panel>
    );
    case "retired-portrait": return (
      <Panel hatch={hatch}>
        <rect x="9" y="7" width="34" height="40" fill={tint} strokeDasharray="3 2" />
        <circle cx="26" cy="22" r="7" fill={paper} />
        <path d="M14 41a12 10 0 0 1 24 0M52 16h21M52 23h14M52 30h18" />
        <path d="M5 50 47 4" stroke={accent} strokeWidth="3" />
      </Panel>
    );
    case "sheets": return <Sheets hatch={hatch} />;
    case "avatar": return <AvatarHead hatch={hatch} />;
    case "sound": return <Speaker hatch={hatch} />;
    case "keys": return <Keys hatch={hatch} />;
    case "palette": return <Palette hatch={hatch} />;
    case "microphone": return <Microphone hatch={hatch} />;
    case "vinyl": return <Vinyl hatch={hatch} />;
    case "illustrations": return <Easel hatch={hatch} />;
    case "profile-editor":
    case "profile": return <Profile hatch={hatch} editing={preview === "profile-editor"} />;
    case "memory": return <Memory hatch={hatch} />;
    case "graph": return <Graph />;
    case "cleanup": return <Bin hatch={hatch} />;
    case "tag": return <Tag hatch={hatch} />;
    case "press": return <Press hatch={hatch} />;
    case "blocks": return <Blocks hatch={hatch} />;
    case "page":
    case "columns": return <Page hatch={hatch} columns={preview === "columns"} />;
    case "post":
    case "reel": return <Post hatch={hatch} reel={preview === "reel"} />;
    case "sort": return <Routing />;
    case "spacing": return <Ruler hatch={hatch} />;
    case "taste-share":
    case "link-share":
    case "keyboard":
    case "phone": return <Phone hatch={hatch} preview={preview} />;
    case "share":
    case "library": return <Folder hatch={hatch} share={preview === "share"} />;
    case "ask":
    case "dictate":
    case "reply": return <Messages preview={preview} />;
    case "carousel":
    case "pause":
    case "toasts": return <Cards preview={preview} />;
    default: return <Panel hatch={hatch}><ConsoleFace preview={preview} /></Panel>;
  }
}
