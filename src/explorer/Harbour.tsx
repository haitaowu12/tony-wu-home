import { useEffect, useState } from "react";
import { Icon } from "./Icons";
import { apps, skyTrain, type AppId } from "./model";
import { edition } from "../content/profile";

const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Vancouver", hour: "numeric", minute: "2-digit",
});

export function VancouverTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(timer);
  }, []);
  return <time className="os-local-time" dateTime={now.toISOString()}>Vancouver <span>{clock.format(now)}</span></time>;
}

// An original pixel-art train for the waterfront. The entire consist runs
// on one transform, with no per-frame JS or separate clocks for the cars.
function Car({ index }: { index: number }) {
  const cab = index === 0 || index === 3;
  const flip = index === 3;
  return <g transform={`translate(${index * 112 + (flip ? 110 : 0)} 0) scale(${flip ? -1 : 1} 1)`}>
    <path fill="#0d173f" d="M3 21h109v6H3zM16 27h15v3H16zm67 0h15v3H83z"/>
    <path fill="#54547d" d="M18 26h10v2H18zm68 0h10v2H86z"/>
    <path fill="#18295e" d="M13 2h23V0h31v2h27v2H13z"/>
    <path fill="#f5baba" d="M36 0h31v1H36zM13 2h81v1H13z"/>
    <path fill="#182553" d={cab ? "M0 14h2v-4h2V7h2V5h3V3h101v22H2v-2H0z" : "M0 3h110v22H0z"}/>
    <path fill="#c8d4f4" d={cab ? "M3 14h2v-4h2V7h3V4h99v20H4v-2H2v-8z" : "M1 4h108v20H1z"}/>
    <path fill="#fff3d7" d="M10 4h99v1H10z"/>
    <path fill="#214799" d="M9 7h100v11H9zM3 19h106v4H3z"/>
    <path fill="#fa9e48" d="M3 18h106v1H3z"/>
    <path fill="#132450" d="M12 8h96v8H12z"/>
    {cab && <>
      <path fill="#091838" d="M1 14h2v-4h2V8h2V6h8v11H1z"/>
      <path fill="#5476bd" d="M5 13h2v-3h2V8h4v3h-2v2H9v2H5z"/>
      <path fill="#ffbf63" d="M8 6h7v1H8z"/>
      <path fill={flip ? "#fffbd1" : "#ff545d"} d="M1 19h4v2H1z"/>
    </>}
    {(!cab ? [2, 32, 45, 58, 86, 98] : [32,45,58,86,98]).map((x, i) =>
      <g key={x} transform={`translate(${x} 9)`}>
        <path fill={(index + i) % 4 === 2 ? "#ee999c" : "#ffda9e"} d="M0 0h10v6H0z"/>
        <path fill="#fff1bb" d="M0 0h10v1H0z"/>
        <path fill="#fdb280" d="M0 1h1v5H0zM7 1h1v5H7z"/>
        {(index + i) % 3 !== 1 && <path fill="#554276" d="M3 2h2v2H3zM2 4h4v2H2zM8 5h2v1H8z"/>}
      </g>)}
    {[17, 71].map(x => <g key={x} transform={`translate(${x} 7)`}>
      <path fill="#0e2245" d="M0 0h14v17H0z"/>
      <path fill="#6683b7" d="M1 1h5v15H1zm7 0h5v15H8z"/>
      <path fill="#ffe1a8" d="M2 2h3v6H2zm7 0h3v6H9z"/>
      <path fill="#365ca4" d="M1 12h5v3H1zm7 0h5v3H8z"/>
    </g>)}
  </g>;
}

export function Train() {
  return <svg viewBox="0 0 446 30" className="os-train" aria-hidden="true" shapeRendering="crispEdges">
    {[0, 1, 2, 3].map(index => <Car index={index} key={index} />)}
  </svg>;
}

export function Harbour() {
  return <div className="os-wallpaper" aria-hidden="true">
    <img src="./assets/harbour.webp" alt="" fetchPriority="high" />
    <div className="os-stars">{Array.from({ length: 26 }, (_, i) =>
      <i key={i} style={{ left: (i * 37 + 9) % 98 + "%", top: (i * 13 + 5) % 28 + "%", animationDelay: -i * .73 + "s" }} />)}</div>
  </div>;
}

const shortcuts = apps.filter(app => app.id !== "welcome" && app.id !== "updates");
export function Home({ open }: { open: (id: AppId, project?: string) => void }) {
  return <div className="os-home-screen" data-home>
    <div className="os-home-layout">
      <section className="os-intro" aria-labelledby="os-home-title">
        <h1 id="os-home-title" tabIndex={-1}>Tony Wu<span aria-hidden="true" /></h1>
        <p>I’m a rail systems engineer in Vancouver.<br className="os-wide-break" /> I make interactive models, maps and games.</p>
        <div className="os-intro-actions">
          <button onClick={() => open("projects")}>Explore projects</button>
          <button data-home-app="updates" onClick={() => open("updates")} title={edition}><i aria-hidden="true" />What’s new</button>
        </div>
      </section>
      <div className="os-rail">
        <div className="os-guideway" aria-hidden="true" />
        <a className="os-game-link" href={skyTrain.link!.href} target="_blank" rel="noopener noreferrer">
          <span className="os-train-label"><Icon name="play" size={20}/> Play SkyTrain</span>
          <span className="os-sr-only"> Metro Vancouver (opens in a new tab)</span>
          <Train />
        </a>
      </div>
      <nav className="os-home-apps" id="os-home-apps" aria-label="Explore Tony OS">
        {shortcuts.map(app => <button key={app.id} data-home-app={app.id} onClick={() => open(app.id)}>
          <span className="os-app-icon"><Icon name={app.icon} size={36} /></span>
          <span>{app.title}</span>
        </button>)}
      </nav>
    </div>
  </div>;
}
