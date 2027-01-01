import { useEffect, useState } from 'react';
import './App.css';

/* ------------------------------------------------------------------ */
/* Project visuals (swap for real screenshots when you have them)      */
/* ------------------------------------------------------------------ */

function AquaSiteVisual() {
  const stations = [[92, 70], [210, 52], [330, 96], [150, 150], [292, 178]];
  return (
    <svg className="visual" viewBox="0 0 440 260" role="img" aria-label="Illustration of the AquaSite siting map">
      <defs>
        <linearGradient id="water" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" className="water-top" />
          <stop offset="1" className="water-bottom" />
        </linearGradient>
      </defs>
      <rect width="440" height="260" fill="url(#water)" />
      {[40, 80, 120, 160, 200, 240].map((y) => <path key={y} d={`M0 ${y} Q110 ${y - 8} 220 ${y} T440 ${y}`} className="contour" />)}
      <path d="M0 200 C60 185 90 215 140 205 S220 170 260 196 S330 236 380 214 S430 200 440 205 V260 H0Z" className="land" />
      <path d="M318 0 C330 30 362 40 380 70 S420 90 440 82 V0Z" className="land" />
      <path d="M178 96 L246 84 L262 132 L196 146Z" className="site" />
      <g className="score">
        <rect x="262" y="118" width="96" height="34" rx="4" />
        <text x="272" y="133" className="score-label">SITE SCORE</text>
        <text x="272" y="146" className="score-value">82 / 100</text>
      </g>
      {stations.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="9" className="station-pulse" style={{ animationDelay: `${i * 0.4}s` }} />
          <circle cx={x} cy={y} r="3.5" className="station" />
        </g>
      ))}
      <text x="14" y="22" className="map-caption">NOAA CO-OPS · ERDDAP</text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* identity-mcp replay: recorded tool output from the sample org       */
/* ------------------------------------------------------------------ */

type ReplayStep = { call: string; result: string[] };
type Replay = { id: string; question: string; steps: ReplayStep[]; answer: string };

// Tool calls and results are copied from real runs of the server against its
// sample data. Replace each `answer` with what Claude actually replied once
// you have recorded a session.
const replays: Replay[] = [
  {
    id: 'admin',
    question: 'Who has admin on billing-service?',
    steps: [
      {
        call: 'who_can_access_repo(repository: "billing-service", minimum_role: "admin")',
        result: ['Linh Nguyen   admin   via team:platform-admins', 'Priya Green   admin   via direct'],
      },
      {
        call: 'recent_changes(identity: "pgreen", days: 7)',
        result: ['2026-10-27  repo_access_granted  by mokafor', '"Direct admin on billing-service granted for the quarter-end audit"'],
      },
    ],
    answer: 'Two people. Linh Nguyen has admin through the platform-admins team. Priya Green has it through a direct grant, added on October 27 for the quarter-end audit. Direct grants skip team review, so that one should come off when the audit ends.',
  },
  {
    id: 'orphans',
    question: 'Which non-human identities have no owner?',
    steps: [
      {
        call: 'list_non_human_identities(unowned_only: true)',
        result: [
          'agent-helpdesk      owner terminated 2026-09-30   Account Operators',
          'ci-legacy-token     owner terminated 2026-09-30   admin:org token scope',
          'svc-backup          owner terminated 2026-09-30   Backup Operators',
          'svc-metrics-export  no owner ever assigned        unused 232 days',
        ],
      },
    ],
    answer: 'Four. Three belonged to Jonas Brandt, who left on September 30, and all three hold privileged access, including the Helpdesk Agent, an AI agent that resets passwords on its own. svc-metrics-export never had an owner and has not been used in 232 days.',
  },
  {
    id: 'leaver',
    question: 'Does anyone who left still have access?',
    steps: [
      {
        call: 'list_governance_findings(kind: "leaver_with_active_access")',
        result: ['CRITICAL  Jonas Brandt, terminated 2026-09-30', 'github account jonas-brandt still enabled, signed in 2026-10-14'],
      },
      {
        call: 'recent_changes(identity: "jbrandt", days: 60)',
        result: ['2026-10-01  deprovisioning_failed', '"left enabled: it owns the token ci-legacy-token, which CI still uses"'],
      },
    ],
    answer: 'Yes, one. Jonas Brandt left on September 30, but his GitHub account is still enabled and signed in two weeks later. Offboarding skipped it because the account owns ci-legacy-token, which CI still depends on. Move that token to an owned service identity, then disable the account.',
  },
];

function McpReplay() {
  const [selected, setSelected] = useState<Replay>(replays[0]);
  const [run, setRun] = useState(0);
  const lastStage = selected.steps.length * 2 + 1;
  const [stage, setStage] = useState(0);

  // Reveal the conversation one beat at a time: question, call, result, ..., answer.
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      setStage(lastStage);
      return;
    }
    setStage(0);
    let current = 0;
    const timer = window.setInterval(() => {
      current += 1;
      setStage(current);
      if (current >= lastStage) window.clearInterval(timer);
    }, 700);
    return () => window.clearInterval(timer);
  }, [selected, run, lastStage]);

  return (
    <div className="replay">
      <div className="replay-head">
        <span className="mono">REPLAY · REAL TOOL OUTPUT · SAMPLE DATA</span>
        <button className="replay-again mono" onClick={() => setRun((n: number) => n + 1)}>↻ Replay</button>
      </div>

      <div className="replay-questions" role="tablist" aria-label="Example questions">
        {replays.map((r) => (
          <button
            key={r.id}
            role="tab"
            aria-selected={selected.id === r.id}
            className={`replay-q ${selected.id === r.id ? 'is-active' : ''}`}
            onClick={() => setSelected(r)}
          >
            {r.question}
          </button>
        ))}
      </div>

      <div className="replay-thread" aria-live="polite">
        <p className="bubble-user">{selected.question}</p>

        {selected.steps.map((step: ReplayStep, i: number) => {
          const called = stage >= i * 2 + 1;
          const returned = stage >= i * 2 + 2;
          if (!called) return null;
          return (
            <div className="tool-call" key={step.call}>
              <div className="tool-call-head">
                <span className={`tool-status ${returned ? 'is-done' : ''}`} aria-hidden="true" />
                <code>{step.call}</code>
              </div>
              {returned && <pre>{step.result.join('\n')}</pre>}
            </div>
          );
        })}

        {stage >= lastStage && (
          <div className="bubble-claude">
            <span className="mono">CLAUDE</span>
            <p>{selected.answer}</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Project visuals for the ISC repos                                     */
/* ------------------------------------------------------------------ */

function TransformVisual() {
  return (
    <div className="code-visual" role="img" aria-label="An ISC transform and its offline test results">
      <pre className="code-json">{`{
  "name": "Lifecycle State - From HR Status",
  "type": "lookup",
  "attributes": {
    "input": { "type": "upper", ... },
    "table": {
      "P": "prehire", "A": "active",
      "L": "leave",   "T": "inactive",
      "default": "inactive"
    }
  }
}`}</pre>
      <pre className="code-run">{`$ isc-transforms test
checked 7 transforms, 0 problem(s)
ok   Lifecycle State: active
ok   Lifecycle State: unknown status fails closed
ok   Username: hyphen and apostrophe are removed
...
19 passed, 0 failed`}</pre>
    </div>
  );
}

function ReviewVisual() {
  const rows = [
    { who: 'Jonas Brandt', what: 'GitHub account · used after leaving', rec: 'revoke' },
    { who: 'Hassan Ali', what: 'Domain Admins · unused 134 days', rec: 'revoke' },
    { who: 'Dev Patel', what: 'tide-api write · from old team', rec: 'modify' },
    { who: 'Ana Reyes', what: 'Platform-Eng · birthright, in use', rec: 'keep' },
  ];
  return (
    <div className="review-visual" role="img" aria-label="An access review queue with recommendations">
      <p className="mono review-head">MANAGER REVIEW · 32 ITEMS · 10 NEED ATTENTION</p>
      {rows.map((r) => (
        <div className="review-row" key={r.who}>
          <div>
            <strong>{r.who}</strong>
            <span>{r.what}</span>
          </div>
          <em className={`rec rec-${r.rec}`}>{r.rec}</em>
        </div>
      ))}
      <p className="mono review-foot">OVERRIDES NEED A COMMENT · NO “APPROVE ALL”</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Aldgate and IIQ AI sandbox visuals                                   */
/* ------------------------------------------------------------------ */

function AldgateVisual() {
  return (
    <figure className="shot-visual">
      <img
        src="img/aldgate-map.webp"
        width={1600}
        height={1125}
        loading="lazy"
        alt="Aldgate page on sample data: a map of AI apps and the tools they reach, with three connections skipping the guard"
      />
      <a className="shot-cta mono" href="demos/agent-passport/">SEE THE GUARD CONSOLE DEMO →</a>
    </figure>
  );
}

function IiqSandboxVisual() {
  return (
    <div className="code-visual" role="img" aria-label="Seeding the sandbox's demo company, and the AI helper refusing a non-local IdentityIQ">
      <pre className="code-json">{`$ python3 seed/generate.py
Wrote 200 people to seed/out/hr.csv and ldap/50-demo-corp.ldif
# 182 active · 5 on leave · 13 terminated
# terminated users keep their LDAP accounts
# svc-legacy: no HR record, member of it-admins`}</pre>
      <pre className="code-run">{`read-only tools
  iiq_search  iiq_get  read_log  search_docs  read_doc
  (no run rule, no import, no aggregation)

> connect to https://iiq.prod.example.com
Refusing to connect to iiq.prod.example.com: only
a local sandbox IIQ is allowed.`}</pre>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Content                                                              */
/* ------------------------------------------------------------------ */

const EMAIL = 'petersenpdx@gmail.com';
const GITHUB = 'https://github.com/petersenpdx';
// Leave empty to hide the button. Use a public résumé without a home address.
const RESUME_URL = '';
const LINKEDIN_URL = '';

// Where an example comes from, so nobody has to guess where ISC was used.
type Provenance = 'Production' | 'Lab' | 'Personal project';
function ProvenanceBadge({ kind, scope }: { kind: Provenance; scope?: string }) {
  const cls = kind === 'Production' ? 'prov-prod' : kind === 'Lab' ? 'prov-lab' : 'prov-personal';
  return <span className={`prov ${cls}`}>{scope ? `${kind} · ${scope}` : kind}</span>;
}

function ProfileLinks() {
  return (
    <>
      {RESUME_URL && <a className="button button-ghost" href={RESUME_URL}>View résumé</a>}
      {LINKEDIN_URL && <a className="button button-ghost" href={LINKEDIN_URL}>LinkedIn</a>}
    </>
  );
}

// Headline proof from production IdentityIQ work (GCI and federal consulting).
const proof = [
  { figure: '10K–15K', label: 'identities per environment governed' },
  { figure: '120+', label: 'applications connected and maintained' },
  { figure: '200+ / 300+', label: 'business and IT roles built' },
  { figure: '8.1 → 8.5', label: 'IdentityIQ upgrades led' },
];

const certifications = [
  { name: 'SailPoint Certified IdentityIQ Engineer', status: 'earned' },
  { name: 'SailPoint Certified ISC Administrator', status: 'earned' },
  { name: 'Microsoft Certified: Azure Fundamentals (AZ-900)', status: 'earned' },
  { name: 'Claude Certified Architect – Foundations', status: 'in progress' },
];

// Proof by area. Every line is already stated elsewhere on the site or confirmed by Mark.
const proofAreas = [
  {
    title: 'Joiner, mover, leaver automation',
    points: [
      'HR-driven joiner, mover, and leaver workflows across AD, SCIM, REST, and flat-file connectors',
      'Access gated on completed training through an LMS integration',
      'BeanShell correlation, build map, and provisioning rules in IdentityIQ',
    ],
  },
  {
    title: 'Governance',
    points: [
      'Certification campaigns for roles, entitlements, and accounts',
      'Event-based reviews when someone transfers or changes manager',
      'Owners and reviews for GitHub bots and tokens',
      'Audit and compliance work under SOX, FedRAMP, CDM, ISO, and CMMI',
      'Closed 3–5 minor findings in each SOX and CMMI audit',
    ],
  },
  {
    title: 'Integrations',
    points: [
      'Active Directory, Entra ID, and Microsoft Graph',
      'GitHub Enterprise Cloud, Oracle EBS, Salesforce, JDBC, SCIM, and web services',
      'CyberArk, BeyondTrust, and Delinea privileged access tools connected to SailPoint',
      'ServiceNow ITSM and Cherwell ticketing for provisioning that cannot be automated',
    ],
  },
  {
    title: 'Leadership',
    points: [
      'Led IdentityIQ upgrades from 8.1 through 8.5',
      'Lead IAM engineer at an Alaska telecom; designed its RBAC framework with application owners',
      'Worked directly with the federal client on identity requirements',
      'Built deployment pipelines and change management with Azure DevOps and GitHub',
      'Senior developer on a six-person federal ICAM team; containerized IdentityIQ on Azure',
    ],
  },
];

const projects = [
  {
    id: 'identity-mcp',
    provenance: 'Lab' as Provenance,
    flip: true,
    tag: 'OPEN SOURCE · ISC APIS · AI AGENTS',
    title: 'identity-mcp',
    blurb: 'An MCP server that lets Claude answer governance questions about people, service accounts, and AI agents. It reads a SailPoint Identity Security Cloud tenant through the ISC Search API, keeps a passport for every AI agent (owner, sponsor, model, access, activity), and flags leavers, orphaned identities, and agents with more access than their sponsor. Read-only, with no tool that can change access.',
    stack: ['Python', 'ISC Search API', 'Model Context Protocol', 'Claude', '54 tests'],
    links: [{ label: 'GitHub', href: `${GITHUB}/identity-mcp` }],
    Visual: McpReplay,
  },
  {
    id: 'aldgate',
    provenance: 'Personal project' as Provenance,
    flip: false,
    tag: 'AI AGENT GOVERNANCE · IIQ',
    title: 'Aldgate',
    blurb: 'Finds every tool the AI apps on a computer can reach, and puts a guard in front of them. It reads the settings of Claude Code, Cursor, Codex and other AI apps, maps each connection, flags the ones that skip the guard, and shows where passwords sit in plain text without showing the values. The guard gives each agent a passport with an owner, expiry and entitlements mapped to specific tools and argument rules, holds the real credentials, and logs every call. Sub-agents can never hold more than their parent, and a REST API lets IdentityIQ certify and revoke agents like any other account. Version 0.1, private and in testing; the SailPoint parts have not yet run live.',
    stack: ['Python', 'Model Context Protocol', 'Local web page', 'SQLite audit log', 'REST API for IIQ'],
    links: [{ label: 'Guard console demo, sample data', href: 'demos/agent-passport/' }],
    Visual: AldgateVisual,
  },
  {
    id: 'iiq-ai-sandbox',
    provenance: 'Personal project' as Provenance,
    flip: true,
    tag: 'PERSONAL PROJECT · IDENTITYIQ · LOCAL AI',
    title: 'IIQ AI sandbox',
    blurb: 'A local IdentityIQ lab in Docker (Tomcat, MySQL, and a fake LDAP) with a seeded demo company of 200 people and planted audit findings. A read-only AI helper reads the sandbox\'s objects, logs, and javadocs, then explains errors and suggests BeanShell and XML. It cannot run rules, import, or aggregate, and it refuses any IIQ that is not local. Bring your own licensed war; the model runs locally or in your own AWS account.',
    stack: ['Docker Compose', 'IdentityIQ', 'Python', 'MCP', 'Ollama or Claude on Bedrock'],
    links: [] as { label: string; href: string }[],
    Visual: IiqSandboxVisual,
  },
  {
    id: 'isc-transforms',
    provenance: 'Lab' as Provenance,
    flip: false,
    tag: 'OPEN SOURCE · ISC TRANSFORMS',
    title: 'isc-transforms',
    blurb: 'Identity profile transforms for ISC (usernames, email, department, lifecycle state) kept as reviewable JSON, with an offline checker and test runner so transform logic is tested in CI before it reaches a tenant. Unknown lifecycle codes fail closed to inactive.',
    stack: ['ISC transforms', 'Python', 'GitHub Actions', '19 test cases'],
    links: [{ label: 'GitHub', href: `${GITHUB}/isc-transforms` }],
    Visual: TransformVisual,
  },
  {
    id: 'access-review',
    provenance: 'Lab' as Provenance,
    flip: true,
    tag: 'OPEN SOURCE · CERTIFICATIONS · AI-ASSISTED',
    title: 'access-review',
    blurb: 'An access certification queue that puts the evidence next to every decision: last use, how access was granted, peer comparison, and a keep, revoke, or modify recommendation. Claude can investigate the flagged items with read-only tools. A person decides every item, and the export is the audit record.',
    stack: ['Python', 'JavaScript', 'Claude', 'Audit export'],
    links: [{ label: 'GitHub', href: `${GITHUB}/access-review` }],
    Visual: ReviewVisual,
  },
  {
    id: 'aquasite',
    provenance: 'Personal project' as Provenance,
    flip: false,
    tag: 'PERSONAL PROJECT · FULL STACK',
    title: 'AquaSite',
    blurb: 'A siting and environmental analysis tool for mariculture farms. It pulls tide, current, and ocean data from NOAA and ERDDAP onto an interactive map, so you can see whether a stretch of water can support a farm.',
    stack: ['Leaflet.js', 'Node.js', 'Express', 'NOAA CO-OPS', 'ERDDAP'],
    links: [] as { label: string; href: string }[],
    Visual: AquaSiteVisual,
  },
];

// IIQ experience mapped to its Identity Security Cloud counterpart.
const iscMap = [
  { iiq: 'Applications and connectors', isc: 'Sources', where: 'Production' as Provenance, mine: '120+ applications through AD, JDBC, Oracle EBS, Salesforce, SCIM, and web services' },
  { iiq: 'Identity mappings and attribute rules', isc: 'Identity profiles and transforms', where: 'Lab' as Provenance, mine: 'Attribute logic rebuilt as tested ISC transforms in isc-transforms' },
  { iiq: 'BeanShell rules', isc: 'Cloud rules and connector rules', where: 'Production' as Provenance, mine: 'Correlation, build map, and provisioning rules across federal and telecom deployments' },
  { iiq: 'Lifecycle events and workflows', isc: 'Lifecycle states and workflows', where: 'Production' as Provenance, mine: 'Joiner, mover, and leaver flows, including access gated on completed training' },
  { iiq: 'Roles, certifications, policies', isc: 'Roles, access profiles, certification campaigns', where: 'Production' as Provenance, mine: '200+ business and 300+ IT roles, with event-based reviews on transfer' },
  { iiq: 'Custom Java and REST integrations', isc: 'ISC REST APIs and SaaS connectors in TypeScript', where: 'Lab' as Provenance, mine: 'ISC Search API client in identity-mcp; React, TypeScript, and Node from startup work' },
];

const work = [
  {
    title: 'Role-based access from the ground up',
    detail: 'Designed the RBAC framework at an Alaska telecom and built the roles in IdentityIQ, with certification campaigns for roles, entitlements, and accounts, and event-based reviews when someone transfers or changes manager.',
    outcome: '200+ business roles · 300+ IT roles',
    flow: 'GCI · 2020–2023',
  },
  {
    title: 'Applications, upgrades, and ticketing',
    detail: 'Connected and maintained applications through AD, JDBC, Oracle EBS, Salesforce, SCIM, and web services, with custom correlation and provisioning rules. Integrated IdentityIQ with Cherwell to open provisioning and deprovisioning tickets, and led the 8.1 and 8.2 upgrades.',
    outcome: '120+ applications · 2 major upgrades',
    flow: 'GCI · 2020–2023',
  },
  {
    title: 'Training-gated onboarding for a federal agency',
    detail: 'Senior SailPoint developer on a team of six for a federal agency. Built joiner, mover, and leaver workflows across AD, SCIM, REST, and flat-file connectors, gated access on completed training through an LMS integration, and containerized IdentityIQ on Azure.',
    outcome: 'Team of 6 · containerized IIQ on Azure',
    flow: 'EASY DYNAMICS · 2023–NOW',
  },
  {
    title: 'Governing GitHub service accounts and bots',
    detail: 'Brought bots and tokens in GitHub Enterprise Cloud under SailPoint governance through direct REST API calls, with human access provisioned through Entra ID and Microsoft Graph.',
    outcome: 'Owners and reviews for non-human identities',
    flow: 'GITHUB REST · MICROSOFT GRAPH',
  },
];

// Career path for the "How I got here" section.
const career = [
  {
    years: '2009–2018',
    title: 'Audit and controls',
    where: 'Quality engineering at Genentech, including a large biotech plant built in South Korea · BIOTRONIK · Berkeley Advanced Biomaterials',
    did: 'Nine years as a quality engineer and auditor in pharma, biotech, and medical devices: inspections, audits, SOPs, CAPA, and change control, and training teams to work within them.',
    gave: 'Access reviews and certifications are audits. I spent nine years on both sides of one.',
    certs: ['ASQ Certified Quality Engineer', 'ASQ Certified Quality Auditor', 'Six Sigma Green Belt'],
  },
  {
    years: '2018–2020',
    title: 'Startups: React, TypeScript, Node',
    where: 'Tech Academy bootcamp · Mission Ready Marketing · GreenStand · co-founder, FairTree',
    did: 'Built a lead-generation app for realtors in React, TypeScript, and Node, and data tools for a nonprofit tracking tree planting. Co-founded FairTree, an environmental consultancy, and stayed with it for five years.',
    gave: 'ISC custom connectors are TypeScript on Node, the stack I shipped startup apps in.',
    certs: [],
  },
  {
    years: '2020–now',
    title: 'SailPoint IIQ and ISC',
    where: 'GCI · Easy Dynamics, federal ICAM',
    did: 'Lead IdentityIQ engineer at an Alaska telecom, then senior SailPoint developer on federal programs, working in IdentityIQ and Identity Security Cloud.',
    gave: 'Where both meet: governance that holds up in an audit and works for the people using it.',
    certs: ['SailPoint IdentityIQ Engineer', 'SailPoint ISC Administrator'],
  },
];

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };
  return (
    <button type="button" className="copy-email" onClick={copy} aria-live="polite">
      {copied ? 'Copied ✓' : 'Copy address'}
    </button>
  );
}

function App() {
  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top"><span className="brand-mark">MP</span>Mark Petersen</a>
        <nav>
          <a href="#work">Work</a>
          <a href="#isc">IIQ → ISC</a>
          <a href="#projects">Projects</a>
          <a href="#about">About</a>
          <a className="nav-contact" href="#contact">Contact</a>
        </nav>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="mono accent">ANCHORAGE, AK · REMOTE</p>
          <h1>IAM Engineer <span className="h1-sep">|</span> <span className="hl">SailPoint IdentityIQ &amp; Identity Security Cloud</span></h1>
          <ul className="proof-row" aria-label="Highlights from production IdentityIQ work">
            {proof.map((p) => (
              <li key={p.label}><strong>{p.figure}</strong><span>{p.label}</span></li>
            ))}
          </ul>
          <p className="hero-sub">Federal ICAM consulting at Easy Dynamics, currently on an IdentityIQ to Identity Security Cloud migration in a regulated federal environment.</p>
          <p className="lede">Joiner, mover, and leaver automation driven from HR, role-based access, and access reviews that hold up in an audit, across Active Directory, Entra ID, GitHub Enterprise, and SCIM and REST applications, for people and non-human identities. Off the clock I build apps and LLM agents to explore how to govern them.</p>
          <ul className="cert-row" aria-label="Certifications">
            {certifications.filter((c) => c.status === 'earned').map((c) => (
              <li key={c.name} className={c.status === 'earned' ? 'cert-earned' : 'cert-progress'}>
                <span aria-hidden="true">{c.status === 'earned' ? '✓' : '◷'}</span>
                <span className="cert-name">{c.name}{c.status !== 'earned' && <em> · {c.status}</em>}</span>
              </li>
            ))}
          </ul>
          {certifications.filter((c) => c.status !== 'earned').map((c) => (
            <p key={c.name} className="cert-next">In progress: {c.name}</p>
          ))}
          <div className="hero-actions">
            <a className="button" href={`mailto:${EMAIL}`}>Email me</a>
            <ProfileLinks />
            <a className="text-link" href="#work">See my work →</a>
          </div>
        </div>
      </section>


      <section className="proof" aria-label="Experience by area">
        <div className="proof-grid">
          {proofAreas.map((area) => (
            <article className="proof-card" key={area.title}>
              <h2>{area.title}</h2>
              <ul>{area.points.map((pt) => <li key={pt}>{pt}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <section className="work" id="work">
        <div className="section-head">
          <p className="mono accent">01 · DAY JOB</p>
          <h2>Identity engineering</h2>
        </div>
        <div className="work-list">
          {work.map((w, i) => (
            <article className="work-row" key={w.title}>
              <span className="mono dim">0{i + 1}</span>
              <div>
                <h3>{w.title}</h3>
                <p>{w.detail}</p>
                <p className="outcome mono">{w.outcome}</p>
              </div>
              <span className="mono flow"><ProvenanceBadge kind="Production" />{w.flow}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="isc" id="isc">
        <div className="section-head">
          <p className="mono accent">02 · IIQ TO ISC</p>
          <h2>The same identity problems, in Identity Security Cloud.</h2>
        </div>
        <div className="isc-table" role="table" aria-label="IdentityIQ experience mapped to Identity Security Cloud">
          <div className="isc-row isc-header" role="row">
            <span role="columnheader">IdentityIQ</span>
            <span role="columnheader">Identity Security Cloud</span>
            <span role="columnheader">My work</span>
          </div>
          {iscMap.map((r) => (
            <div className="isc-row" role="row" key={r.isc}>
              <span role="cell" className="isc-iiq">{r.iiq}</span>
              <span role="cell" className="isc-isc"><span className="isc-arrow" aria-hidden="true">→</span>{r.isc}</span>
              <span role="cell" className="isc-mine"><ProvenanceBadge kind={r.where} scope={r.where === 'Production' ? 'IIQ' : 'ISC'} />{r.mine}</span>
            </div>
          ))}
        </div>
        <article className="migration">
          <p className="mono accent">SKILL · IIQ TO ISC MIGRATION</p>
          <h3>Assessment and planning for moving IIQ to ISC</h3>
          <p>Inventorying applications, rules, and workflows; deciding what moves as configuration, what becomes a transform or cloud rule, and what needs to be redesigned; and sequencing the move so certifications and lifecycle events keep running.</p>
        </article>
      </section>

      <section className="projects" id="projects">
        <div className="section-head">
          <p className="mono accent">03 · THINGS I BUILD</p>
          <h2>Projects</h2>
        </div>
        <div className="project-grid">
          {projects.map(({ id, provenance, flip, tag, title, blurb, stack, links: plinks, Visual }) => (
            <article key={id} className={`project project-featured ${flip ? 'project-flip' : ''}`}>
              <div className="project-visual"><Visual /></div>
              <div className="project-body">
                <p className="mono accent"><ProvenanceBadge kind={provenance} />{tag}</p>
                <h3>{title}</h3>
                <p>{blurb}</p>
                <div className="chips">{stack.map((s) => <span key={s}>{s}</span>)}</div>
                {plinks.length > 0 && (
                  <div className="project-links">
                    {plinks.map((l) => <a key={l.label} href={l.href}>{l.label} ↗</a>)}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>


      <section className="career" id="about">
        <div className="section-head">
          <p className="mono accent">04 · HOW I GOT HERE</p>
          <h2>Quality taught me to audit. Code taught me to build. Identity is where I do both.</h2>
          <p className="career-origin mono">B.S. CHEMISTRY · UNIVERSITY OF OREGON</p>
        </div>
        <ol className="career-path">
          {career.map((c) => (
            <li className="career-step" key={c.title}>
              <span className="career-dot" aria-hidden="true" />
              <p className="mono accent">{c.years}</p>
              <h3>{c.title}</h3>
              <p className="career-where">{c.where}</p>
              <p className="career-did">{c.did}</p>
              <p className="career-gave">{c.gave}</p>
              {c.certs.length > 0 && (
                <div className="chips">{c.certs.map((cert) => <span key={cert}>{cert}</span>)}</div>
              )}
            </li>
          ))}
        </ol>
      </section>

      <footer id="contact">
        <div>
          <p className="mono accent">05 · CONTACT</p>
          <h2>Hiring for SailPoint or ISC? Let’s talk.</h2>
          <p>Open to remote IAM engineering roles. Email me and I’ll send a résumé tailored to your role.</p>
        </div>
        <div className="contact-card">
          <p className="mono dim">EMAIL</p>
          <a className="contact-email" href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <div className="contact-actions">
            <a className="button" href={`mailto:${EMAIL}?subject=SailPoint%20role`}>Write an email</a>
            <CopyEmail />
            <ProfileLinks />
          </div>
          <p className="contact-more">
            <a href={GITHUB}>GitHub ↗</a>
            <span>Anchorage, Alaska · UTC−9 · remote</span>
          </p>
        </div>
        <p className="footer-note mono">© 2026 MARK PETERSEN · MADE IN ALASKA</p>
      </footer>
    </main>
  );
}

export default App;
