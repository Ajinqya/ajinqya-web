import { useRef, useState } from "react";
import styles from "./homepage.module.css";

export function Pulldown({ onRep }: { onRep: () => void }) {
  const [reps,setReps] = useState(0);
  const bar = useRef<SVGGElement>(null);
  const stack = useRef<SVGGElement>(null);
  const cable = useRef<SVGPathElement>(null);
  const lift = useRef<SVGPathElement>(null);
  const moving = useRef(false);
  async function pull() {
    if (moving.current) return;
    moving.current = true;
    onRep();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const options = { duration: 540, iterations: 2, direction: "alternate", easing: "ease-in-out" } as const;
      const animations = [
        lift.current!.animate([{transform:"scaleY(1)"},{transform:"scaleY(.42)"}],options),
        bar.current!.animate([{transform:"translateY(0)"},{transform:"translateY(116px)"}],options),
        stack.current!.animate([{transform:"translateY(0)"},{transform:"translateY(-116px)"}],options),
        cable.current!.animate([{transform:"scaleY(1)"},{transform:"scaleY(3.9)"}],options),
      ];
      await Promise.allSettled(animations.map(a=>a.finished));
    }
    setReps(n=>n+1);
    moving.current = false;
  }
  return <button data-rep className={styles.rep} onClick={pull} aria-label="Do a 70 kg lat pulldown">
    <svg viewBox="0 0 600 450" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <g transform="translate(0 13)" stroke="#aaa" strokeLinejoin="round">
      {/* Feet and cross member share the keyboard's oblique projection. */}
      {[128,340].map(x=><g key={x} transform={`translate(${x} 395)`}>
        <path d="M0 0l95 -49h38L38 0ZM38 0l95 -49v12L38 12Z" fill="#222"/>
        <rect width="38" height="12" fill="#111"/>
      </g>)}
      <path d="M161 378l15 -8h214l-15 8v13H161ZM375 378l15 -8v13l-15 8" fill="#171717"/>
      {[135,230].map(x=><g key={x} transform={`translate(${x} 0)`}>
        <path d="M0 44l16 -8h15L15 44v330H0ZM15 44l16 -8v330l-16 8Z" fill="#1d1d1d"/>
        <path d="M0 44H15V374" fill="none"/>
      </g>)}
      <path d="M158 52V371M222 52V371" fill="none"/>
      <path d="M135 38l17 -9h219l-17 9ZM354 38l17 -9v16l-17 9Z" fill="#222"/>
      <rect x="135" y="38" width="219" height="16" fill="#191919"/>
      <path d="M190 32H350M245 55L270 80H245" />
      {[190,350].map(x=><g key={x}><circle cx={x} cy="44" r="12" fill="#111"/><circle cx={x} cy="44" r="5"/></g>)}
      <path ref={lift} d="M190 32V232" style={{transformOrigin:"190px 32px"}}/>
      <g className={styles.tension}>
      <path ref={cable} d="M350 56V96" style={{transformOrigin:"350px 56px"}}/>
      <g ref={bar}>
        <circle cx="350" cy="100" r="4"/>
        <path d="M211 144L263 105H437L489 144L483 151L434 115H266L217 151ZM251 114L257 122M449 114L443 122" fill="#181818"/>
        {Array.from({length:10},(_,i)=><path key={i} stroke="#777" d={`M${219+i*3} ${139-i*2.25}l5 6M${481-i*3} ${139-i*2.25}l-5 6`}/>)}
      </g>
      </g>
      <g ref={stack}>
        <path fill="#252525" d="M156 232l21 -11h69l-21 11Z"/>
        {Array.from({length:10},(_,i)=><g key={i}>
          <path transform={`translate(0 ${232+i*14})`} d="M225 0l21 -11v12l-21 11Z" fill="#272727" stroke="#777"/>
          <rect x="156" y={232+i*14} width="69" height="12" rx="2" fill="#191919"/>
          <circle cx="190" cy={238+i*14} r="2" fill={i===9?"white":"none"}/>
        </g>)}
      </g>
      <path d="M245 256H320L339 265H280L245 276Z" fill="#191919"/>
      <path fill="#222" d="M307 378v-55h17v55ZM324 378l14 -7v-49h-14ZM275 311l40 -21h108l-40 21v19l40 -21v-19M245 268h52v14h-52Z"/>
      <rect x="275" y="311" width="108" height="19" rx="6" fill="#171717"/>
      <rect x="280" y="265" width="74" height="28" rx="14" fill="#171717"/>
      <circle cx="339" cy="279" r="13"/><circle cx="339" cy="279" r="4"/>
      </g>
    </svg>
    <small aria-live="polite">{reps ? reps + (reps===1?" rep":" reps") : "Best: 70 kg"}</small>
  </button>;
}
