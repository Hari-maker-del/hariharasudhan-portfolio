import { Component, Suspense, lazy, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { about, person, projects, scenes, type Project, type SceneId } from './content';
import Art, { Mark } from './Art';
import RunbookDemo from './RunbookDemo';
import DrawKolam from './DrawKolam';
import { bus } from './bus';

const Stage = lazy(() => import('./three/Stage'));
const vars = (id: SceneId) => { const s = scenes.find(x => x.id === id)!; return { '--bg': s.bg, '--fg': s.fg, '--soft': s.soft, '--accent': s.accent, '--on': s.onAccent } as CSSProperties; };

const forced = () => new URLSearchParams(location.search).get('view') === '3d';
/** False when WebGL is missing, or would be drawn by the CPU instead of a graphics chip. */
function hasGpu() {
  const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !forced() });
  const info = gl?.getExtension('WEBGL_debug_renderer_info'), chip = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl && (forced() || !/swiftshader|llvmpipe|software|basic render/i.test(chip));
}

function Scene({ id, children, after }: { id: SceneId; children: ReactNode; after?: ReactNode }) {
  return (
    <section className={`scene scene-${id}`} id={id} data-scene={id} style={vars(id)}>
      <div className="pin"><div className="copy">{children}</div><Art id={id} /></div>
      {after}
    </section>
  );
}

const Out = ({ href, children, kind = '' }: { href: string; children: ReactNode; kind?: string }) => <a className={`btn ${kind}`} href={href} target="_blank" rel="noopener">{children}</a>;

function ProjectScene({ p }: { p: Project }) {
  return (
    <Scene id={p.id}>
      <h2>{p.name}</h2>
      <p className="lead">{p.purpose}</p>
      {p.id === 'runbook' && <RunbookDemo />}
      <div className="proof">
        {p.shot && <a className="shot" href={`/shots/${p.shot.src}-960.webp`} target="_blank" rel="noopener"><img src={`/shots/${p.shot.src}-480.webp`} srcSet={`/shots/${p.shot.src}-480.webp 480w, /shots/${p.shot.src}-960.webp 960w`} sizes="(max-width: 859px) 44vw, 340px" width="480" height="300" alt={p.shot.alt} loading="lazy" decoding="async" /></a>}
        <div>
          <p className="built"><span>Built with</span> {p.stack}</p>
          {(p.live || p.code) && <div className="row">
            {p.live && <Out href={p.live}>Open live site<span className="sr"> of {p.name}</span></Out>}
            {p.code && <Out href={p.code} kind={p.live ? 'line' : ''}>View code<span className="sr"> of {p.name}</span></Out>}
          </div>}
        </div>
      </div>
    </Scene>
  );
}

/** If anything in 3D fails, the designed 2D page takes over. */
class Flat extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn('3D unavailable, showing the 2D page.', e); this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function App() {
  const [three, setThree] = useState(false);
  const [can, setCan] = useState(false);
  const [now, setNow] = useState<SceneId>('top');
  const [menu, setMenu] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains('can3d')) return;
    if (!hasGpu()) { root.classList.remove('can3d'); return; }
    setCan(true);
    // Text first: the 3D waits until the page is loaded and the browser is idle
    let t = 0;
    const go = () => { t = window.setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(() => setThree(true), { timeout: 1200 }) : setThree(true)), 150); };
    if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
    return () => { clearTimeout(t); removeEventListener('load', go); };
  }, []);
  const flat = () => { document.documentElement.classList.remove('can3d', 'on3d'); setThree(false); setCan(false); document.getElementById(now)?.scrollIntoView({ behavior: 'instant' }); };

  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('[data-scene]')];
    let raf = 0;
    const read = () => { raf = 0; const mid = innerHeight / 2; const e = els.findLast(x => x.getBoundingClientRect().top <= mid); if (e) setNow(e.dataset.scene as SceneId); };
    const on = () => { raf ||= requestAnimationFrame(read); };
    read(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', on); removeEventListener('resize', on); };
  }, []);
  useEffect(() => { document.querySelector('meta[name=theme-color]')?.setAttribute('content', scenes.find(s => s.id === now)!.bg); }, [now]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent) { if (e.key !== 'Escape') return; menuBtn.current?.focus(); }
      else if ((e.target as Element).closest('.work')) return;
      setMenu(false);
    };
    addEventListener('keydown', close); addEventListener('pointerdown', close);
    return () => { removeEventListener('keydown', close); removeEventListener('pointerdown', close); };
  }, [menu]);

  // Links to a scene: the camera lifts over the line and drops into that loop
  const go = (e: React.MouseEvent) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]'); if (!a) return;
    setMenu(false);
    const i = scenes.findIndex(s => `#${s.id}` === a.getAttribute('href'));
    if (i < 0 || !bus.jump || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); history.pushState(null, '', `#${scenes[i].id}`); bus.jump(i);
    const target = document.getElementById(scenes[i].id)?.querySelector<HTMLElement>('h1,h2'); target?.setAttribute('tabindex', '-1'); target?.focus({ preventScroll: true });
  };
  const switchView = () => { try { localStorage.setItem('view', can ? '2d' : '3d'); } catch { /* private mode */ } location.href = location.pathname + (can ? '?view=2d' : '?view=3d'); };

  return (
    <div onClick={go}>
      <a className="skip" href="#puthumai">Skip to projects</a>
      {three && <Flat onFail={flat}><Suspense fallback={null}><Stage onFail={flat} /></Suspense></Flat>}

      <header style={vars(now)}>
        <a className="brand" href="#top" aria-label="Hariharasudhan, back to start"><Mark /><span>Hariharasudhan</span></a>
        <nav aria-label="Main">
          <div className="work">
            <button ref={menuBtn} aria-expanded={menu} aria-controls="projects" onClick={() => setMenu(!menu)}>Work</button>
            <ul id="projects" hidden={!menu}>{projects.map(p => <li key={p.id}><a href={`#${p.id}`} aria-current={now === p.id || undefined}><i style={{ background: scenes.find(s => s.id === p.id)!.bg }} />{p.name}</a></li>)}</ul>
          </div>
          <a href="#about" aria-current={now === 'about' || undefined}>About</a>
          <a href="#contact" aria-current={now === 'contact' || undefined}>Contact</a>
          <a href={person.resume} download>Resume</a>
        </nav>
      </header>

      <nav className="rail" aria-label="Scenes" style={vars(now)}>
        {scenes.map(s => <a key={s.id} href={`#${s.id}`} aria-current={now === s.id || undefined}><span>{s.label}</span></a>)}
      </nav>

      <main>
        <Scene id="top">
          <h1>{person.name}</h1>
          <p className="lead">{person.role}</p>
          <div className="row">
            <a className="btn" href="#puthumai">See my work</a>
            <a className="btn line" href={person.resume} download>Resume</a>
            <a className="btn line" href="#contact">Contact</a>
          </div>
        </Scene>

        {projects.map(p => <ProjectScene key={p.id} p={p} />)}

        <Scene id="about">
          <h2>About me</h2>
          <p className="lead">{about.intro}</p>
          <div className="facts">
            <div>
              <h3>Skills</h3>
              <dl>{about.skills.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </div>
            <div>
              <h3>Internships</h3>
              <dl>{about.internships.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
              <h3>Education</h3>
              <dl><div><dt>{about.education[0]}</dt><dd>{about.education[1]}</dd></div></dl>
              <h3>I speak</h3>
              <p>{about.spoken}</p>
            </div>
          </div>
        </Scene>

        <Scene id="contact" after={<><DrawKolam /><footer><p>A kolam is drawn at the doorstep of Tamil homes to welcome people in. Thanks for walking along this one.</p><button className="plain" onClick={switchView}>{can ? 'Use the 2D version' : 'Try the 3D version'}</button></footer></>}>
          <h2>Let’s talk</h2>
          <p className="lead">I’m open to internships, collaborations and conversations about software and AI projects.</p>
          <a className="mail" href={`mailto:${person.email}`}>{person.email}</a>
          <div className="row">
            <Out href={person.linkedin}>LinkedIn</Out>
            <Out href={person.github} kind="line">GitHub</Out>
            <a className="btn line" href={person.resume} download>Resume</a>
          </div>
        </Scene>
      </main>
    </div>
  );
}
