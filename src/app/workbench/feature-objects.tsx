// Shared inks for the 180 × 108 Workbench drawings.
export const paper = "var(--canvas)";
export const ink = "currentColor";
export const tint = "color-mix(in srgb, currentColor 9%, var(--canvas))";
export const accent = "var(--bg-brand-strong)";

type Shading = { hatch: string };

export function Photograph() {
  return (
    <>
      <rect width="48" height="39" fill={paper} />
      <path d="M4 4H44V31H4Z" fill={tint} />
      <circle cx="34" cy="12" r="5" fill={accent} />
      <path d="M4 28 17 13 27 25 33 20 44 30V31H4Z" fill={paper} />
      <path d="m13 18 4-5 6 7-5-2-2 2Z" fill={ink} />
    </>
  );
}

function RecordDisc() {
  return (
    <>
      <circle r="28" fill={ink} />
      {[17, 20, 24].map(r => <circle key={r} r={r} stroke={paper} opacity=".5" />)}
      <circle r="11" fill={accent} />
      <circle r="2" fill={paper} />
    </>
  );
}

export function Taste({ hatch }: Shading) {
  return (
    <>
      <path d="M22 79 98 43 156 72 81 106Z" fill={hatch} stroke="none" />
      <path d="M33 49 103 16 148 39 78 72Z" fill={tint} />
      <g transform="matrix(1 -.47 0 1 100 38)">
        <g data-move="lift"><RecordDisc /></g>
      </g>
      <g transform="matrix(1 -.47 .18 1 41 37)">
        <Photograph />
      </g>
      <g transform="matrix(1 -.47 -.12 1 102 46)">
        <rect width="36" height="29" fill={paper} />
        <path d="M6 23 15 4h5l8 19h-5l-2-5h-9l-2 5Zm8-9h6l-3-7Z" fill={ink} fillRule="evenodd" />
      </g>
      <path d="M33 49 78 72V101L33 78Z" fill={tint} />
      <path d="M33 49 78 72V101L33 78Z" fill={hatch} />
      <path d="m38 57 35 18m-35 0 35 18" />
      <g transform="matrix(1 -.47 0 1 78 72)">
        <path d="M0 0H70V29H0Z" fill={paper} />
        <path d="M5 4H65M5 25H65" />
        <path d="M35 22 27 14C21 7 32 4 35 10 38 4 49 7 43 14Z" fill={accent} />
        <path d="M6 14h12m35 0h11" strokeWidth="2" />
      </g>
    </>
  );
}

export function Archive({ hatch }: Shading) {
  return (
    <>
      <path d="M42 75 94 49 161 79 107 106Z" fill={hatch} stroke="none" />
      <path d="M51 28 99 4 134 22 86 46Z" fill={paper} />
      <path d="M51 28 86 46V92L51 74Z" fill={tint} />
      <path d="M51 28 86 46V92L51 74Z" fill={hatch} />
      <g transform="matrix(1 -.5 0 1 86 46)">
        <rect width="48" height="46" fill={tint} />
        <rect x="2" y="2" width="44" height="20" fill={paper} />
        <path d="M14 8h20v7H14Zm4 3.5h12" />
        <rect x="2" y="24" width="44" height="20" fill={ink} />
        <g data-move="lift">
          <path d="M5 38V24H8V18H24V24H40V38Z" fill={paper} />
          <path d="M12 45V29H28V24H44V29H50V45Z" fill={paper} />
          <path d="M14 32h32M14 36h32" />
        </g>
        <path d="M2 24 20 42V62L2 44Z" fill={tint} />
        <rect x="20" y="42" width="44" height="20" fill={paper} />
        <path d="M32 48H52V55H32Zm4 3.5h12" />
      </g>
      <g data-move="turn">
        <path d="M60 61a15 15 0 1 1-1-17l5-5v15H49l5-5a9 9 0 1 0 0 12Z" fill={accent} />
      </g>
    </>
  );
}

export function Outline({ hatch }: Shading) {
  return (
    <>
      <path d="M29 84 92 57 152 84 89 106Z" fill={hatch} stroke="none" />
      <path d="M38 13 90 30 142 13V84L90 102 38 84Z" fill={tint} />
      <path d="M38 80 90 98 142 80M90 98v4" />
      {[1, -1].map(side => (
        <g key={side} transform={`matrix(${side} .35 0 1 ${90 - 49 * side} 9)`}>
          <path d="M0 0H41Q47 0 49 4V70Q46 67 41 67H0Z" fill={paper} />
          <path d="M7 11h22m-22 25h28" strokeWidth="2.8" />
          <path d="M7 17h34M7 21h34M7 25h24M7 42h34M7 46h34M7 50h34M7 54h20" />
        </g>
      ))}
      <path d="M114 18 124 15V41l-5-3-5 6Z" fill={accent} />
      <g transform="matrix(1 .35 0 1 22 25)">
        <path d="M0 0h9M0 8h5M0 16h5M0 32h5M0 40h9M0 48h5" strokeWidth="1.6" />
        <path d="M0 24h12" stroke={accent} strokeWidth="3" />
        <g data-move="slide">
          <path d="M15 24 21 18V13H61V35H21V30Z" fill={paper} />
          <path d="M27 21h23" stroke={accent} strokeWidth="3" />
          <path d="M27 27h28" />
        </g>
      </g>
    </>
  );
}

export function Masonry({ hatch }: Shading) {
  return (
    <g transform="matrix(1 -.3 0 1 34 38)">
      <g transform="scale(.7)"><Photograph /></g>
      <path d="M0 32H34V65H0Z" fill={paper} />
      <g transform="translate(17 49) scale(.5)"><RecordDisc /></g>
      <rect x="39" y="-7" width="35" height="42" fill={tint} />
      <path d="M44 27 54 1h5l10 26h-5l-3-7h-9l-3 7Zm10-12h5l-2.5-8Z" fill={ink} fillRule="evenodd" />
      <g data-move="lift">
        <rect x="39" y="40" width="35" height="31" fill={accent} />
        <path d="m52 49 11 7-11 7Z" fill={paper} />
      </g>
      <rect x="79" width="34" height="27" fill={paper} />
      <path d="M85 7h17M85 13h22M85 18h15" strokeWidth="1.6" />
      <rect x="79" y="32" width="34" height="33" fill={paper} />
      <circle cx="93" cy="46" r="10" fill={hatch} />
      <circle cx="100" cy="52" r="9" fill={accent} />
    </g>
  );
}

// A wooden pencil, with the tip at the local origin.
function Pencil() {
  return (
    <g transform="rotate(37)">
      <g data-move="lift">
        <path d="M-6-14V-72H6V-14L0 0Z" fill={paper} />
        <path d="M-6-14V-61H6V-14L3-16 0-14-3-16Z" fill={accent} />
        <path d="M-3-16v-45M3-16v-45M-6-65H6M-6-69H6" />
        <path d="M-2-5H2L0 0Z" fill={ink} />
      </g>
    </g>
  );
}

export function Easel({ hatch }: Shading) {
  return (
    <>
      <path d="M31 94 117 61 151 76 68 106Z" fill={hatch} stroke="none" />
      <path d="M70 34 51 99H44L64 31M84 28 112 92H105L79 35M90 26 137 70H129L87 35" fill={paper} />
      <g transform="matrix(1 -.32 -.17 1 59 31)">
        <path d="M27 1v-12h8V1M-5 55H72V60H-5Z" fill={tint} />
        <g transform="scale(1.4)"><Photograph /></g>
        <path d="M26-3h10v6H26Z" fill={ink} />
      </g>
      <g transform="translate(104 83)"><Pencil /></g>
    </>
  );
}

export function Person() {
  return (
    <>
      <circle cy="-5" r="6" fill={paper} />
      <path d="M-11 12q1-10 11-10t11 10Z" fill={accent} />
    </>
  );
}

export function Profile({ hatch, editing }: Shading & { editing: boolean }) {
  return (
    <>
      <path d="M29 85 127 49 154 65 56 101Z" fill={hatch} stroke="none" />
      <g transform="matrix(1 -.35 0 1 39 42)">
        {editing ? <path d="M0 0h83v61H0Z" fill={paper} /> : (
          <>
            <path d="M8-8H84V48H8Z" fill={tint} />
            <path d="M0 0H83V56H0Z" fill={paper} />
            <path d="M8 8h25v38H8Z" fill={tint} />
          </>
        )}
        <g transform="translate(21 24)"><Person /></g>
        <path d="M41 15h30M41 22h19" strokeWidth="2.4" />
        {editing ? <path d="M41 32h32M9 44h59M9 50h39" /> : (
          <g data-move="lift">
            <path d="M44 33H97V60H78L67 70V60H44Z" fill={paper} />
            <path d="M50 47q8 0 9-9 1 9 9 9-8 1-9 9-1-8-9-9Z" fill={accent} />
            <path d="M74 43h16M74 50h11" />
          </g>
        )}
      </g>
      {editing && <g transform="translate(96 75)"><Pencil /></g>}
    </>
  );
}

export function Memory({ hatch }: Shading) {
  return (
    <>
      <path d="M31 88 111 53 151 74 69 105Z" fill={hatch} stroke="none" />
      <g transform="matrix(1 -.42 0 1 32 42)">
        <g transform="scale(1.45)"><Photograph /></g>
        <g data-move="lift">
          <path d="M47 36H114V70H73L59 81V70H47Z" fill={paper} />
          <path d="M56 48h26M56 55h47M56 62h34" strokeWidth="1.8" />
          <path d="M99 34c-5-8-17-1-9 7l9 8 9-8c8-8-4-15-9-7Z" fill={accent} />
        </g>
      </g>
    </>
  );
}

export function Graph() {
  return (
    <>
      <path d="M34 41 82 16 93 56 139 27 134 80 93 56 57 90 34 41 93 56" strokeWidth="1.5" />
      <path d="M82 16 139 27M57 90 134 80" strokeDasharray="3 4" />
      {[[34, 41], [82, 16], [139, 27], [57, 90], [134, 80]].map(([x, y]) => (
        <g key={x} transform={`matrix(1 -.32 0 1 ${x} ${y})`}>
          <rect x="-12" y="-9" width="24" height="18" fill={paper} />
          <path d="M-7-3H7M-7 2H2" strokeWidth="1.6" />
        </g>
      ))}
      <g data-move="pulse">
        <circle cx="93" cy="56" r="16" fill={paper} />
        <circle cx="93" cy="56" r="11" fill={accent} />
        <circle cx="93" cy="56" r="4" fill={paper} />
      </g>
    </>
  );
}

export function Bin({ hatch }: Shading) {
  return (
    <>
      <ellipse cx="93" cy="92" rx="39" ry="11" fill={hatch} stroke="none" />
      <path d="M60 42 65 88a25 9 0 0 0 50 0l5-46" fill={tint} />
      <ellipse cx="90" cy="42" rx="30" ry="10" fill={ink} />
      <path d="M70 53 74 87M110 53 106 87M81 57 83 91M99 57 97 91M90 58V92" strokeWidth="2" />
      <g transform="rotate(-18 90 38)">
        <g data-move="press">
          <path d="M72 49V21h36v23q-16 10-36 5Z" fill={paper} />
          <path d="M78 27h21m-21 6h16m-16 6h23" strokeWidth="1.7" />
        </g>
      </g>
      <g transform="rotate(15 90 20)">
        <path d="M57 17v5a33 9 0 0 0 66 0v-5" fill={tint} />
        <ellipse cx="90" cy="17" rx="33" ry="9" fill={accent} />
        <path d="M82 18V10h16v8" strokeWidth="3" />
      </g>
    </>
  );
}

export function Tag({ hatch }: Shading) {
  return (
    <>
      <path d="M24 84 107 48 146 69 61 103Z" fill={hatch} stroke="none" />
      <g transform="matrix(1 -.39 0 1 40 55)">
        <path d="M0 20 23 0H87V44H23Z" fill={paper} />
        <path d="M0 20v5l23 24h64v-5H23Z" fill={tint} />
        <circle cx="16" cy="21" r="4" />
        <path d="M15 21C-28 27-18-16 4 0M32 17h37M32 26h25" strokeWidth="2" />
        <g data-move="lift">
          <circle cx="84" cy="3" r="17" fill={accent} />
          <path d="M78-1q1-8 8-6 7 3 1 10l-9 9h13" stroke={paper} strokeWidth="2.6" />
        </g>
      </g>
    </>
  );
}

export function Press({ hatch }: Shading) {
  return (
    <>
      <path d="M27 74 104 33 151 58 75 100Z" fill={hatch} stroke="none" />
      <path d="M34 61 105 23 145 45V56L74 94 34 72Z" fill={tint} />
      <path d="M34 61 74 83 145 45M74 83v11" />
      <g data-move="press">
        <path d="M42 53 106 19 137 36V48L73 82 42 65Z" fill={paper} />
        <path d="M42 53 106 19 137 36 73 70Z" fill={accent} />
        <path d="m76 50 5 3 22-19" stroke={paper} strokeWidth="3" />
      </g>
      <path d="M63 15v16m-6-6 6 6 6-6m-19 9-7-7m34-8 4-9" strokeWidth="2" />
    </>
  );
}


// Floating blocks and folded pages use the same sloping baseline as the cards.
export function Blocks({ hatch }: Shading) {
  return (
    <g transform="matrix(1 -.34 0 1 46 31)">
      <path d="M-8 64H82L98 75H8Z" fill={hatch} stroke="none" />
      {[0, 23, 46].map(y => (
        <g key={y} transform={`translate(${y === 23 ? 19 : 0} ${y})`}>
          <g data-move={y === 23 ? "slide" : undefined}>
            <path d="M0 0H78V18H0Z" fill={y === 23 ? accent : paper} />
            <path d="M0 18l4 4H82V4L78 0V18Z" fill={tint} />
            <path d="M-6 4v10M-10 4v10" strokeWidth="2" strokeDasharray=".1 4.8" />
            <path d="M8 6h43M8 12h59" stroke={y === 23 ? paper : ink} strokeWidth="2" />
          </g>
        </g>
      ))}
    </g>
  );
}

export function Page({ hatch, columns }: Shading & { columns: boolean }) {
  return (
    <g transform="matrix(1 -.34 0 1 51 26)">
      <path d="M-12 63H79L91 76H2Z" fill={hatch} stroke="none" />
      <path d="M0 0H58L74 16V71H0Z" fill={paper} />
      <path d="M58 0V16H74Z" fill={tint} />
      <path d="M9 12h31" strokeWidth="3.5" />
      {columns ? (
        <>
          <g transform="translate(8 22) scale(.56)"><Photograph /></g>
          <path d="M9 50h24M9 55h20M9 60h23M44 23h22M44 28h21M44 33h16M44 38h22" />
          <rect x="44" y="44" width="22" height="16" fill={hatch} />
          <g data-move="slide">
            <path d="M39 20v44" stroke={accent} strokeWidth="2" />
            <circle cx="39" cy="41" r="4" fill={accent} />
          </g>
        </>
      ) : (
        <>
          <path d="M9 23h55M9 29h47M9 35h52M9 41h30" />
          <g data-move="lift">
            <path d="M-15 47H55V68H9L-3 76V68H-15Z" fill={paper} />
            <path d="M-7 54h42M-7 61h28" strokeWidth="2" />
            <path d="M44 46 68 22M50 22h18v18" stroke={accent} strokeWidth="4" />
          </g>
        </>
      )}
    </g>
  );
}

export function Post({ hatch, reel }: Shading & { reel: boolean }) {
  return (
    <g transform="matrix(1 -.32 0 1 52 27)">
      <path d="M-12 69H78L93 78H1Z" fill={hatch} stroke="none" />
      <rect width="76" height="72" fill={paper} />
      {reel ? (
        <>
          <rect x="8" y="8" width="60" height="56" fill={ink} />
          {[4, 72].map(x => <path key={x} d={`M${x} 4v64`}
            strokeDasharray="3 5" strokeWidth="2" />)}
          <g data-move="pulse">
            <circle cx="38" cy="36" r="18" fill={accent} />
            <path d="m34 27 13 9-13 9Z" fill={paper} />
          </g>
        </>
      ) : (
        <>
          <circle cx="10" cy="9" r="4" fill={accent} />
          <path d="M20 9h22M62 9h7M8 62h28" strokeWidth="2" />
          <g transform="translate(7 17) scale(1.29 1.12)"><Photograph /></g>
          <g data-move="slide">
            <path d="M45 52h46v20H63l-8 8v-8H45Z" fill={paper} />
            <path d="M53 62h29" stroke={accent} strokeWidth="3" strokeDasharray="2 7" />
          </g>
        </>
      )}
    </g>
  );
}

export function Routing() {
  return (
    <g transform="matrix(1 -.26 0 .9 30 36)">
      <path d="M58 25V38M20 46V38H98V46" strokeDasharray="3 3" />
      <path d="m15 42 5 5 5-5m68 0 5 5 5-5" />
      <g data-move="press">
        <path d="M30-8H86V14H63L52 24V14H30Z" fill={paper} />
        <path d="M39-2h37M39 5h21" strokeWidth="2" />
      </g>
      {[0, 77].map(x => (
        <g key={x} transform={`translate(${x} 41)`}>
          <path d="M-4 0H9l4 6H44V33H-4Z" fill={tint} />
          <path d="M-4 33 2 13H50L44 33Z" fill={x ? paper : accent} />
          <path d="M16 23H31" stroke={x ? ink : paper} strokeWidth="2" />
        </g>
      ))}
    </g>
  );
}

export function Ruler({ hatch }: Shading) {
  return (
    <>
      <path d="M23 84 125 29 156 46 55 101Z" fill={hatch} stroke="none" />
      <g transform="matrix(1 -.54 1 .54 25 75)">
        <path d="M0 0H103V27H0Z" fill={paper} />
        <path d="M0 27l-4 4H99L103 27ZM103 0 99 4" fill={tint} />
        {Array.from({ length: 20 }, (_, i) => (
          <path key={i} d={`M${4 + i * 5} 0v${i % 4 ? 6 : 13}`} />
        ))}
        <circle cx="12" cy="18" r="4" fill={hatch} />
        <g data-move="slide">
          <path d="M39-4H55V30H39Z" fill={accent} />
          <path d="M47 1v22m-4-5 4 5 4-5" stroke={paper} strokeWidth="2" />
        </g>
      </g>
    </>
  );
}

export function Menu({ slash }: { slash: boolean }) {
  const icons = slash
    ? ["M9 8v6m7-6v6m-7-3h7", "M9 23h7m-7 3h7m-7 3h4", "M9 38h7v6H9Z"]
    : ["M9 9h5v5H9Zm3-3h5v5", "M9 26h7m-3-3 3 3-3 3", "M9 38h7m-6 2v4h5v-4"];
  const selected = slash ? 0 : 1;
  return (
    <g transform="matrix(1 -.32 0 1 33 41)">
      <rect width="77" height="56" fill={tint} />
      <path d="M10 9h35M10 17h58M10 40h50M10 47h43" />
      {slash ? (
        <path d="M12 35 21 22" strokeWidth="3" />
      ) : (
        <path d="M-6 21v13M-11 21v13" strokeWidth="2.4" strokeDasharray="1 5" />
      )}
      <g transform={slash ? "translate(26 18)" : "translate(48 8)"}>
        <g data-move="lift">
          <rect x="4" y="4" width="65" height="52" fill={tint} />
          <rect width="65" height="52" fill={paper} />
          <rect x="4" y={4 + 15 * selected} width="57" height="14" fill={accent} />
          {icons.map((icon, i) => (
            <g key={icon} stroke={i === selected ? paper : ink} strokeWidth="1.7">
              <path d={`M20 ${11 + i * 15}h${i === 1 ? 21 : 32}`} />
              <path d={icon} />
            </g>
          ))}
        </g>
      </g>
    </g>
  );
}

export function Portrait({ grid }: { grid: boolean }) {
  return (
    <g transform="matrix(1 -.32 0 1 57 32)">
      <rect x="-5" y="-4" width="68" height="68" fill={tint} />
      <rect width="68" height="68" fill={paper} />
      {grid && Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M${10 + i * 8} 0v68M0 ${10 + i * 8}h68`} opacity=".22" />
      ))}
      <path d="M14 23 34 14l20 9v21L34 55 14 44Z" fill={tint} />
      <path d="M14 29v-8h5v-5h7v-5h21v5h6v4h4v11h-8v-6H37v-4h-7v5H20v6Z" fill={ink} />
      <path d="M26 44h5v3h6v-3h5" strokeWidth="2" />
      <g data-move="glasses">
        <path d="M12 28h21v12H12Zm23 0h21v12H35Z" fill={accent} />
        <path d="M23 32v4m21-4v4" strokeWidth="3" stroke={paper} />
      </g>
      {grid ? (
        <path d="M-18 17h26m-13-13v26M60 52h24m-12-12v24" strokeWidth="1.5" />
      ) : (
        <g transform="translate(66 59)">
          <circle r="15" fill={accent} />
          <path d="M-7 0-2 5 8-5" stroke={paper} strokeWidth="3" />
        </g>
      )}
    </g>
  );
}

export function Swatches({ hatch }: Shading) {
  return (
    <g transform="matrix(1 -.34 0 1 36 34)">
      <path d="M-6 59H86L104 73H10Z" fill={hatch} stroke="none" />
      <rect width="89" height="63" fill={paper} />
      <rect x="7" y="7" width="75" height="12" fill={tint} />
      <path d="M13 13h33" strokeWidth="2" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={7 + (i % 5) * 16} y={25 + Math.floor(i / 5) * 16} width="11" height="11"
          fill={i < 5 ? ink : accent} opacity={.22 + i % 5 * .18} />
      ))}
      <g data-move="slide">
        <path d="M82 52 102 72" strokeWidth="8" />
        <circle cx="71" cy="42" r="19" fill={paper} strokeWidth="3" />
        <rect x="62" y="33" width="18" height="18" fill={accent} />
      </g>
    </g>
  );
}

export function SharedTheme() {
  return (
    <g transform="matrix(1 -.32 0 1 29 36)">
      <rect width="71" height="53" fill={paper} />
      <path d="M0 10H71M6 5h1m4 0h1m4 0h1M20 11v42M6 18h9M6 24h9M6 30h7" />
      <rect x="50" y="32" width="71" height="53" fill={ink} />
      <path d="M50 42h71M57 37h1m4 0h1m4 0h1M78 53h31M78 60h22M78 67h27"
        stroke={paper} strokeWidth="1.6" />
      <g data-move="turn">
        <circle cx="50" cy="42" r="18" fill={paper} />
        <path d="M50 24a18 18 0 0 1 0 36Z" fill={accent} />
        <circle cx="50" cy="42" r="6" fill={ink} />
      </g>
    </g>
  );
}

export function Controls() {
  return (
    <g transform="matrix(1 -.32 0 1 40 34)">
      <rect width="75" height="50" fill={paper} />
      <path d="M6 9h19M6 16h33M6 22h28" />
      <path d="M50 16v9h18v-9M59 19V6m-5 5 5-5 5 5" strokeWidth="2" />
      <g data-move="lift">
        <rect x="21" y="32" width="78" height="46" fill={paper} />
        <g transform="translate(39 54)"><Person /></g>
        <path d="M56 47h30M56 54h17" strokeWidth="2" />
        <rect x="70" y="62" width="21" height="8" fill={accent} />
        <path d="m89 37 5 5m0-5-5 5" />
      </g>
    </g>
  );
}
