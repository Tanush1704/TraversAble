import { useState } from 'react';
import { Accessibility, AlertTriangle, ArrowRight, CheckCircle2, CircleHelp, Clock3, Footprints, Gauge, MapPin, Navigation, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import Map3D from './components/Map3D';
import { buildingNodes, profiles } from './data/building';
import { planJourney, type JourneyPlan } from './lib/agent';
import { requestAgentPlan } from './lib/agentApi';
import type { AgentEvent, MobilityProfile, RouteResult } from './types';

const defaultJourney = { start: 'reception', destination: 'cardiology', profile: 'wheelchair' as MobilityProfile };
const initialPlan = planJourney(defaultJourney);

function RouteCard({ title, route, color, muted = false }: { title: string; route: RouteResult | null; color: string; muted?: boolean }) {
  return <div className={`route-card ${muted ? 'route-muted' : ''}`}><div className="route-card-top"><span className="route-swatch" style={{ background: color }} /><span>{title}</span>{route && <span className="route-time">{route.minutes} min</span>}</div>{route ? <><div className="route-path">{route.labels.map((label, i) => <span key={`${label}-${i}`}>{label}{i < route.labels.length - 1 && <ArrowRight size={13} />}</span>)}</div><div className="route-meta">{route.distance} m · {route.caveats[0] ?? 'Accessibility metadata checked'}</div></> : <div className="route-meta warning-text">No accessible route available under current conditions.</div>}</div>;
}

function Timeline({ events }: { events: AgentEvent[] }) {
  return <div className="timeline">{events.map((item) => <div className="timeline-item" key={item.id}><div className={`timeline-icon ${item.state}`}>{item.state === 'warning' ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}</div><div><div className="timeline-title">{item.title}<span>{item.timestamp}</span></div><div className="timeline-detail"><code>{item.tool}()</code> {item.detail}</div></div></div>)}</div>;
}

export default function App() {
  const [journey, setJourney] = useState(defaultJourney);
  const [plan, setPlan] = useState<JourneyPlan>(initialPlan);
  const [floor, setFloor] = useState<0 | 1>(1);
  const [reported, setReported] = useState(false);
  const [clarification, setClarification] = useState('');
  const [query, setQuery] = useState('I use a wheelchair. Take me from reception to cardiology.');
  const [mode, setMode] = useState<'llm-tool-calling' | 'deterministic-fallback' | 'local-fallback'>('local-fallback');
  const [fallbackLabel, setFallbackLabel] = useState('Local deterministic fallback active');
  const [loading, setLoading] = useState(false);
  const statusLabel = plan.routeStatus === 'resilient' ? 'Resilient route' : plan.routeStatus === 'fragile' ? 'Fragile route' : 'Blocked route';
  const modeLabel = mode === 'llm-tool-calling' ? 'Live LLM · tool calling' : fallbackLabel;

  const runAgent = async (message: string, nextJourney: typeof journey, barrier?: { barrierType: 'lift' | 'corridor'; location: string }) => {
    setLoading(true);
    const response = await requestAgentPlan({ message, journey: nextJourney, barrier });
    setPlan(response.plan);
    setMode(response.mode);
    setFallbackLabel(response.fallbackLabel ?? '');
    setClarification(response.clarification ?? '');
    setLoading(false);
  };

  const submit = () => {
    const destination = /pharmacy/i.test(query) ? 'pharmacy' : /radiology/i.test(query) ? 'radiology' : /cardiology/i.test(query) ? 'cardiology' : '';
    const profile = /crutch/i.test(query) ? 'crutches' : /wheelchair/i.test(query) ? 'wheelchair' : journey.profile;
    const start = /reception/i.test(query) ? 'reception' : journey.start;
    const nextJourney = { ...journey, start, destination, profile };
    setJourney(nextJourney);
    void runAgent(query, nextJourney);
  };

  const selectProfile = (profile: MobilityProfile) => {
    const nextJourney = { ...journey, profile };
    setJourney(nextJourney);
    void runAgent(query, nextJourney);
  };

  const reportBarrier = () => {
    setReported(true);
    void runAgent(`${query} A lift has just been reported broken. Replan autonomously.`, journey, { barrierType: 'lift', location: 'lift-b-0' });
  };

  return <div className="app-shell"><header className="topbar"><div className="brand"><div className="brand-mark"><span /><span /><span /></div><div><div className="brand-name">TraversAble</div><div className="brand-tagline">The route changes. Your destination doesn't.</div></div></div><div className="header-right"><span className="sim-badge"><span className="live-dot" /> Simulated building</span><span className="team-label">TwoBrainCells · Hackathon 2026</span><button className="icon-button" aria-label="Help"><CircleHelp size={19} /></button></div></header>
    <main className="workspace"><section className="hero-row"><div><div className="eyebrow"><Sparkles size={14} /> ACCESSIBLE JOURNEYS, VERIFIED</div><h1>Find a way through.<br /><em>Keep moving forward.</em></h1><p className="hero-copy">An autonomous navigation agent for the moments when a building doesn't go to plan.</p>{clarification && <p className="clarification"><CircleHelp size={14} /> {clarification}</p>}</div><div className="hero-stat"><div className="stat-icon"><ShieldCheck size={19} /></div><div><strong>{modeLabel}</strong><span>{loading ? 'Agent is executing tools…' : 'Every route check is traceable'}</span></div></div></section>
    <section className="grid-layout"><div className="left-column"><div className="panel request-panel"><div className="panel-heading"><div><span className="panel-kicker">01 · YOUR JOURNEY</span><h2>Where do you need to go?</h2></div><span className="agent-pill"><span className="pulse" /> {loading ? 'Working' : 'Agent ready'}</span></div><div className="request-input"><textarea value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Navigation request" /><button onClick={submit} aria-label="Plan journey" disabled={loading}><Navigation size={18} /></button></div><div className="request-hint"><Sparkles size={14} /> Try “I’m using crutches, from reception to radiology”</div><div className="profile-row"><span>Mobility profile</span>{(Object.keys(profiles) as MobilityProfile[]).map((profile) => <button key={profile} className={`profile-chip ${journey.profile === profile ? 'selected' : ''}`} onClick={() => selectProfile(profile)}>{profile === 'wheelchair' ? <Accessibility size={16} /> : <Footprints size={16} />}{profiles[profile].label}</button>)}</div></div>
      <div className="panel map-panel"><div className="map-heading"><div><span className="panel-kicker">02 · SPATIAL PLAN</span><h2>Mercy General · indoor map</h2></div><div className="floor-switch"><button className={floor === 0 ? 'active' : ''} onClick={() => setFloor(0)}>Ground</button><button className={floor === 1 ? 'active' : ''} onClick={() => setFloor(1)}>Level 1</button></div></div><Map3D primary={plan.primary} backup={plan.backup} floor={floor} /><div className="map-legend"><span><i className="legend-line primary" />Primary route</span><span><i className="legend-line backup" />Backup route</span><span><i className="legend-box" />Verified node</span><span className="unverified-note"><AlertTriangle size={13} /> Lift status is simulated</span></div></div>
    </div><aside className="right-column"><div className="panel status-panel"><div className="status-heading"><span className={`status-dot ${plan.routeStatus}`} /><div><span className="panel-kicker">ROUTE RESILIENCE</span><h2>{statusLabel}</h2></div><Gauge size={22} className="muted-icon" /></div><p>{plan.routeStatus === 'resilient' ? 'Two accessible options are available if conditions change.' : plan.routeStatus === 'fragile' ? 'One accessible option remains. A barrier would block this journey.' : 'There is currently no verified accessible route.'}</p><div className="route-stack"><RouteCard title="Primary route" route={plan.primary} color="#6ce5be" /><RouteCard title="Backup route" route={plan.backup} color="#eea64b" muted={!plan.backup} /></div></div>
      <div className="panel activity-panel"><div className="panel-heading compact"><div><span className="panel-kicker">03 · AGENT ACTIVITY</span><h2>What the agent did</h2></div><span className="live-label"><span className="pulse" /> {mode === 'llm-tool-calling' ? 'Live tools' : 'Fallback'}</span></div><Timeline events={plan.events} /></div>
      <div className="panel barrier-panel"><div className="barrier-heading"><div className="barrier-icon"><AlertTriangle size={17} /></div><div><h3>Something changed?</h3><p>Report a barrier and the agent will replan.</p></div></div><button className="barrier-button" onClick={reportBarrier} disabled={reported || loading}><AlertTriangle size={16} />{reported ? 'Barrier reported · replanned' : 'Report broken lift / corridor'}</button>{reported && <div className="replan-note"><RefreshCw size={14} /> Lift B marked unavailable. Route recalculated by the backend agent.</div>}</div>
    </aside></section></main><footer><span><MapPin size={14} /> Mercy General is fictional simulated data</span><span><Clock3 size={14} /> Estimates are not a substitute for on-site confirmation</span><span>Built by TwoBrainCells</span></footer></div>;
}
