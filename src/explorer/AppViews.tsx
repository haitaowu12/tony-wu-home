import { useEffect, useRef, useState } from "react";
import { edition, recentProjects, profile, type SelectedProject } from "../content/profile";
import { usePreview } from "../components/ScreenshotViewer";
import { Train } from "./Harbour";
import { Icon } from "./Icons";
import { matchesProject, skyTrain, projectId, projectTitle, publicProjects, statusLabel, type AppId } from "./model";

type OpenApp = (id: AppId, project?: string) => void;

function ProjectArt({ project }: { project: SelectedProject }) {
  if (project === skyTrain) return <span className="os-harbour-cover"><Train /></span>;
  if (project.cover) return <img className="os-project-cover" src={project.cover} alt="" width="800" height="480" />;
  if (project.preview) return <img src={project.preview.smallSrc} alt="" width={project.preview.width} height={project.preview.height} loading="lazy" />;
  return <span className="os-title-art" data-kind={project.group} aria-hidden="true">
    <Icon name={project.group === "learning" ? "play" : "folder"} size={38} />
    <b>{project.themes[0]}</b>
  </span>;
}

export function Updates({ open }: { open: OpenApp }) {
  return <article className="os-updates">
    <header><p className="os-kicker">{edition}</p><h2>What’s new</h2></header>
    {recentProjects.map(item => <section key={item.title}>
      <div className="os-update-art"><ProjectArt project={item} /></div>
      <div><p className="os-kicker">{item.update!.label}</p>
        <h3>{item.title}</h3><p>{item.update!.text}</p>
        <div className="os-actions">
          {item.link && <a className="os-text-link" href={item.link.href} target="_blank" rel="noopener noreferrer">{item.link.label}<span className="os-sr-only"> (opens in a new tab)</span></a>}
          <button className="os-text-button" onClick={() => open("projects", projectId(item))} aria-label={`About ${item.title}`}>{item.link ? "Details" : `About ${item.title}`}</button>
        </div>
      </div>
    </section>)}
    <button className="os-text-button" onClick={() => open("research")}>Explore research and publications</button>
  </article>;
}

export function ProjectDetail({ project, back }: { project: SelectedProject; back?: () => void }) {
  const openPreview = usePreview();
  return <article className="os-project-detail">
    {back && <button className="os-back" onClick={back}> All projects</button>}
    <header><p className="os-kicker">{statusLabel(project)}</p><h2 tabIndex={-1}>{projectTitle(project)}{project.chineseTitle && <span lang="zh">{project.chineseTitle}</span>}</h2><p className="os-detail-lead">{project.teaser ?? project.summary}</p></header>
    {(project.link || project.learningGuide) && <div className="os-actions">
      {project.link && <a className="os-button" href={project.link.href} target="_blank" rel="noopener noreferrer">{project.link.label === "Open" ? `Open ${projectTitle(project)}` : project.link.label}<span className="os-sr-only"> (opens in a new tab)</span></a>}
      {project.learningGuide && <a className="os-text-link" href={project.learningGuide.href} target="_blank" rel="noopener noreferrer">{project.learningGuide.label}<span className="os-sr-only"> (opens in a new tab)</span></a>}
    </div>}
    {(project === skyTrain || project.cover) && <div className="os-route-art"><ProjectArt project={project} /></div>}
    {project.preview && <figure className="os-project-image"><a href={project.preview.src} aria-label={`View full screenshot: ${projectTitle(project)}`} aria-haspopup="dialog" onClick={event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || typeof HTMLDialogElement === "undefined") return;
      event.preventDefault(); openPreview({ project, trigger: event.currentTarget });
    }}><img src={project.preview.src} srcSet={`${project.preview.smallSrc} 720w, ${project.preview.src} ${project.preview.width}w`} sizes="(max-width: 760px) 90vw, 800px" width={project.preview.width} height={project.preview.height} alt={project.preview.alt} loading="lazy" /><span><Icon name="maximize" size={15} /> Enlarge screenshot</span></a></figure>}
    <div className="os-project-copy">
      {project.teaser && <p>{project.summary}</p>}
      {project.origin && <section><h3>Why I built it</h3>{project.origin.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</section>}
      {project.group === "atlas" && <section><h3>How the atlas grew</h3><p>{profile.atlasStory.basis}</p><a className="os-text-link" href={profile.atlasStory.source.href} target="_blank" rel="noopener noreferrer">{profile.atlasStory.source.label}<span className="os-sr-only"> (opens in a new tab)</span></a></section>}
      {project.title === "SE Tailoring Model" && <section><h3>The tailoring approach</h3>{profile.featuredStory.steps.map(step => <div key={step.label}><h4>{step.title}</h4><p>{step.text}</p></div>)}</section>}
      {project.resources && <section><h3>Keep exploring</h3><ul className="os-resource-list">{project.resources.map(link => <li key={link.href}><a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}<span className="os-sr-only"> (opens in a new tab)</span></a></li>)}</ul></section>}
      <ul className="os-tags" aria-label="Topics">{project.themes.map(theme => <li key={theme}>{theme}</li>)}</ul>
    </div>
  </article>;
}

const categories = [{ id: "all", title: "All projects", shortTitle: "All", icon: "grid" }, { id: "engineering", title: "Engineering", shortTitle: "Engineering", icon: "folder" }, { id: "history", title: "History", shortTitle: "History", icon: "globe" }, { id: "learning", title: "Learning & play", shortTitle: "Play", icon: "play" }];
const belongs = (project: SelectedProject, category: string) => category === "all" || (category === "engineering" && (project.group === "tool" || project.group === "anatomy")) || (category === "history" && project.group === "atlas") || (category === "learning" && project.group === "learning");
const orderedProjects = [...publicProjects].sort((a, b) => (a.update?.order ?? Infinity) - (b.update?.order ?? Infinity));

export function Projects({ selected, select }: { selected?: string; select: (id?: string) => void }) {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const surface = useRef<HTMLDivElement>(null);
  const collections = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const listScroll = useRef(0);
  const previousSelection = useRef(selected);
  const project = publicProjects.find(item => projectId(item) === selected);
  const filtered = orderedProjects.filter(item => belongs(item, category) && matchesProject(item, query));
  useEffect(() => {
    const controls = collections.current;
    if (!controls) return;
    const measure = () => {
      const selectedButton = controls.querySelector<HTMLButtonElement>(`[data-category="${category}"]`);
      if (selectedButton) setIndicator({ x: selectedButton.offsetLeft, y: selectedButton.offsetTop, width: selectedButton.offsetWidth, height: selectedButton.offsetHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(controls);
    return () => observer.disconnect();
  }, [category, project]);
  useEffect(() => {
    const previous = previousSelection.current;
    previousSelection.current = selected;
    if (previous === selected) return;
    if (project) {
      surface.current?.closest(".os-window-content")?.scrollTo(0, 0);
      surface.current?.querySelector<HTMLElement>(".os-project-detail h2")?.focus({ preventScroll: true });
    } else if (previous) {
      const list = surface.current?.querySelector<HTMLElement>(".os-project-list");
      if (list) list.scrollTop = listScroll.current;
      const card = surface.current?.querySelector<HTMLButtonElement>(`[data-project-id="${previous}"]`);
      card?.focus({ preventScroll: true });
    }
  }, [selected, project]);
  if (project) return <div className="os-projects-root" ref={surface}><ProjectDetail project={project} back={() => select(undefined)} /></div>;
  return <div className="os-projects-root" ref={surface}><div className="os-project-browser">
    <aside className="os-project-sidebar" aria-label="Project collections"><p className="os-kicker">Collections</p><div className="os-collection-controls" ref={collections}><span className="os-collection-indicator" aria-hidden="true" style={{ width: indicator.width, height: indicator.height, transform: `translate(${indicator.x}px, ${indicator.y}px)` }} />{categories.map(item => <button key={item.id} data-category={item.id} className={category === item.id ? "is-selected" : ""} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}><Icon name={item.icon} size={18} /><span className="os-collection-label">{item.title}</span><span className="os-collection-short">{item.shortTitle}</span><span className="os-collection-count">{publicProjects.filter(project => belongs(project, item.id)).length}</span></button>)}</div><p className="os-sidebar-note">Find a project by name or try a topic like rail, leadership or SysML.</p></aside>
    <div className="os-project-list" onScroll={event => { listScroll.current = event.currentTarget.scrollTop; }}><header className="os-list-header"><div><h2>{categories.find(item => item.id === category)?.title}</h2></div><label className="os-inline-search"><Icon name="search" size={17} /><input type="search" aria-label="Filter projects" placeholder="Find a project" value={query} onChange={event => setQuery(event.target.value)} /></label></header>
      <p className="os-result-count" aria-live="polite">{filtered.length} {filtered.length === 1 ? "project" : "projects"}</p>
      {filtered.length ? <div className="os-project-grid" key={category}>{filtered.map(item => <button className="os-project-card" key={item.title} data-project-id={projectId(item)} onClick={() => select(projectId(item))}>
        <div className="os-project-card__image"><ProjectArt project={item} /></div>
        <div className="os-project-card__text"><small>{statusLabel(item)}</small><h3>{projectTitle(item)}</h3><p>{item.teaser ?? item.summary}</p><span>Explore project </span></div>
      </button>)}</div> : <div className="os-empty"><Icon name="search" size={32} /><h3>No matching projects</h3><p>Try a different word or search all collections.</p><button className="os-button" onClick={() => { setQuery(""); setCategory("all"); }}>Show all projects</button></div>}
    </div>
  </div></div>;
}

export function Playground({ open }: { open: OpenApp }) {
  const feature = publicProjects.find(item => item.title === "Breakwater")!;
  return <div className="os-playground"><header><p className="os-kicker">Learning through play</p><h2>Games for one or a whole team.</h2><p>Pilot a rescue boat or run a workshop where each team sees a different part of the problem.</p></header>
    <button className="os-play-feature" onClick={() => open("projects", projectId(feature))}><img src={feature.preview!.src} width={feature.preview!.width} height={feature.preview!.height} alt={feature.preview!.alt} /><span><small>Single-player</small><strong>{feature.title}</strong><span>{feature.teaser}</span><b>Explore the game</b></span></button>
    <div className="os-play-list">{publicProjects.filter(item => item.group === "learning" && item !== feature).map(item => <button key={item.title} onClick={() => open("projects", projectId(item))}><span className="os-shelf-icon"><Icon name="play" size={28} /></span><span><small>{statusLabel(item)}</small><strong>{projectTitle(item)}</strong><span>{item.teaser}</span></span></button>)}</div>
  </div>;
}

export function About() {
  return <article className="os-reading os-about"><header><span className="os-monogram"><img src="./tony/neutral.png" width="362" height="362" alt="Tony’s pixel-art portrait" /></span><div><p className="os-kicker">The person behind the desk</p><h2>{profile.identity.fullName}</h2><p>{profile.identity.title}<br />{profile.identity.credentials}</p></div></header>
    <h3>{profile.about.title}</h3>{profile.about.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    <section><h3>How I work</h3><ol className="os-practice">{profile.practice.map((step, index) => <li key={step.title}><span>0{index + 1}</span><div><h4>{step.title}</h4><p>{step.summary}</p></div></li>)}</ol></section>
    <section><h3>Professional community</h3><p>{profile.community}</p></section>
    <details><summary>Experience &amp; credentials</summary>{profile.experienceChapters.map(chapter => <section key={chapter.title}><p className="os-kicker">{chapter.period} · {chapter.industry}</p><h4>{chapter.title}</h4><p>{chapter.role}</p><p>{chapter.summary}</p><ul>{chapter.highlights.map(highlight => <li key={highlight}>{highlight}</li>)}</ul></section>)}<h4>Recognition &amp; credentials</h4><ul>{profile.recognition.map(item => <li key={item}>{item}</li>)}</ul></details>
  </article>;
}

export function Research() {
  return <article className="os-reading os-research"><header><p className="os-kicker">Papers, patents & practice</p><h2>Research &amp; publications.</h2><p>My work on technical leadership, systems engineering and aircraft engine controls.</p></header>
    {profile.publications.map(item => <section key={item.title}><p className="os-kicker">{item.kind === "patent" ? "Patent" : "Conference work"}</p><h3>{item.title}</h3><p className="os-citation">{item.status}</p><p>{item.summary}</p>{item.link && <a className="os-text-link" href={item.link.href} target="_blank" rel="noopener noreferrer">{item.link.label}<span className="os-sr-only"> (opens in a new tab)</span></a>}</section>)}
    <details open><summary>Research in progress</summary>{profile.fieldNotes.slice(1).map(note => <section key={note.title}><p className="os-kicker">{note.status}</p><h3>{note.title}</h3><p>{note.summary}</p>{"link" in note && note.link && <a className="os-text-link" href={note.link.href} target="_blank" rel="noopener noreferrer">{note.link.label}<span className="os-sr-only"> (opens in a new tab)</span></a>}</section>)}</details>
  </article>;
}

export function Contact() {
  return <article className="os-contact"><span className="os-shelf-icon"><Icon name="mail" size={32} /></span><p className="os-kicker">A conversation starts here</p><h2>Let’s compare notes.</h2><p>Working through a systems integration question, exploring responsible AI in engineering, or developing a learning idea? Send me a note on LinkedIn with a little context and what you’d like to explore together.</p><div className="os-actions"><a className="os-button" href={profile.links[0].href} target="_blank" rel="noopener noreferrer">Contact me on LinkedIn<span className="os-sr-only"> (opens in a new tab)</span></a><a className="os-text-link" href="https://github.com/haitaowu12" target="_blank" rel="noopener noreferrer">Explore my GitHub<span className="os-sr-only"> (opens in a new tab)</span></a></div></article>;
}
