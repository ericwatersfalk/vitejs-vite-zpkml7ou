import { useState, useEffect } from 'react';

const API = 'https://api.anthropic.com/v1/messages';

async function callClaude(system, messages, max_tokens = 1000) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens,
      system,
      messages,
    }),
  });
  const data = await res.json();
  return (
    data.content
      ?.map((b) => b.text || '')
      .join('')
      .trim() || ''
  );
}

function parseJSON(raw) {
  try {
    return JSON.parse(raw.replace(/```json|```/g, '').trim());
  } catch {
    return null;
  }
}

// ── MOCK REGISTRY DATA (scraped/enriched profiles) ─────────────────
const REGISTRY = [
  {
    id: 'meridian-labs',
    company: 'Meridian Labs',
    domain: 'meridian-labs.com',
    agent_id: 'agent://meridian-labs.com/procurement-v1',
    status: 'ghost', // ghost | claimed
    industry: 'FinTech',
    stage: 'Series B',
    raised: '$42M',
    employees: 180,
    engineering_team: 45,
    location: 'San Francisco, CA',
    data_sources: ['Crunchbase', 'LinkedIn', 'BuiltWith'],
    last_enriched: '2026-02-28',
    infrastructure: {
      cloud: 'AWS',
      architecture: 'Microservices — 12 services',
      api_layer: ['REST (internal)', 'Partial GraphQL'],
      backend: ['Node.js', 'Go'],
      frontend: ['React', 'TypeScript'],
      databases: ['PostgreSQL', 'Redis', 'DynamoDB'],
    },
    pain_signals: [
      'Hiring: Senior Platform Engineer (API infrastructure)',
      'Hiring: GraphQL / Backend Engineer',
      'G2 review mentions API inconsistency pain',
    ],
    proposals_waiting: 3,
    match_score: null,
  },
  {
    id: 'stackflow',
    company: 'StackFlow',
    domain: 'stackflow.io',
    agent_id: 'agent://stackflow.io/procurement-v1',
    status: 'ghost',
    industry: 'DevTools',
    stage: 'Series A',
    raised: '$18M',
    employees: 65,
    engineering_team: 28,
    location: 'Austin, TX',
    data_sources: ['Crunchbase', 'GitHub', 'StackShare'],
    last_enriched: '2026-03-01',
    infrastructure: {
      cloud: 'GCP',
      architecture: 'Monorepo — moving to services',
      api_layer: ['REST APIs', 'gRPC internal'],
      backend: ['Python', 'TypeScript'],
      frontend: ['Next.js', 'React'],
      databases: ['PostgreSQL', 'BigQuery'],
    },
    pain_signals: [
      'Hiring: API Platform Lead',
      'GitHub: 3 open repos on API tooling',
      "Job post mentions 'fragmented data layer'",
    ],
    proposals_waiting: 1,
    match_score: null,
  },
  {
    id: 'novahealth',
    company: 'NovaHealth',
    domain: 'novahealth.com',
    agent_id: 'agent://novahealth.com/procurement-v1',
    status: 'claimed',
    industry: 'HealthTech',
    stage: 'Series B',
    raised: '$67M',
    employees: 320,
    engineering_team: 80,
    location: 'Boston, MA',
    data_sources: ['Crunchbase', 'LinkedIn', 'BuiltWith', 'Job postings'],
    last_enriched: '2026-03-02',
    infrastructure: {
      cloud: 'AWS',
      architecture: 'Microservices — 20+ services',
      api_layer: ['REST APIs', 'GraphQL (Apollo)'],
      backend: ['Java', 'Node.js'],
      frontend: ['React', 'TypeScript'],
      databases: ['MySQL', 'Redis', 'S3'],
    },
    pain_signals: [
      'Active vendor evaluation Q1 2026',
      'HIPAA compliance requirements',
      'Engineering blog: API gateway migration post',
    ],
    proposals_waiting: 7,
    match_score: null,
  },
  {
    id: 'loopcommerce',
    company: 'Loop Commerce',
    domain: 'loopcommerce.com',
    agent_id: 'agent://loopcommerce.com/procurement-v1',
    status: 'ghost',
    industry: 'SaaS / eCommerce',
    stage: 'Series A',
    raised: '$22M',
    employees: 90,
    engineering_team: 22,
    location: 'New York, NY',
    data_sources: ['Crunchbase', 'BuiltWith'],
    last_enriched: '2026-02-20',
    infrastructure: {
      cloud: 'AWS',
      architecture: 'Monolith — partial microservices',
      api_layer: ['REST APIs'],
      backend: ['Ruby on Rails', 'Node.js'],
      frontend: ['Vue.js'],
      databases: ['PostgreSQL', 'Elasticsearch'],
    },
    pain_signals: [
      'Hiring: Backend Engineer (API experience required)',
      'Slow migration from monolith mentioned in job posts',
    ],
    proposals_waiting: 0,
    match_score: null,
  },
  {
    id: 'axon-security',
    company: 'Axon Security',
    domain: 'axon.security',
    agent_id: 'agent://axon.security/procurement-v1',
    status: 'ghost',
    industry: 'Cybersecurity SaaS',
    stage: 'Series B',
    raised: '$55M',
    employees: 210,
    engineering_team: 60,
    location: 'Tel Aviv / SF',
    data_sources: ['Crunchbase', 'LinkedIn', 'GitHub'],
    last_enriched: '2026-03-01',
    infrastructure: {
      cloud: 'AWS + GCP',
      architecture: 'Microservices — 30+ services',
      api_layer: ['REST APIs', 'GraphQL', 'gRPC'],
      backend: ['Go', 'Python', 'Rust'],
      frontend: ['React', 'TypeScript'],
      databases: ['PostgreSQL', 'Cassandra', 'Kafka'],
    },
    pain_signals: [
      'Complex multi-cloud API surface',
      'GitHub: active GraphQL federation exploration',
      'Hiring: API Platform Engineer x2',
    ],
    proposals_waiting: 5,
    match_score: null,
  },
];

const SELLER_DEFAULT = {
  agent_id: 'agent://grafbase.com/seller-v1',
  org: 'Grafbase',
  product: {
    name: 'Grafbase',
    category: 'GraphQL Federation & API Gateway',
    value_props: [
      'Unify fragmented APIs',
      'Sub-100ms edge caching',
      'Reduce frontend-backend coupling',
    ],
    tech_fit: [
      'Microservices',
      'REST APIs',
      'Node.js / TypeScript',
      'Cloud infrastructure',
    ],
    incompatible: ['No API layer', 'No cloud infra'],
  },
  icp: {
    stages: ['Series A', 'Series B'],
    team_size: '10-200 engineers',
    industries: ['FinTech', 'SaaS', 'DevTools', 'HealthTech'],
  },
};

function scoreColor(s) {
  return s >= 70 ? '#10b981' : s >= 50 ? '#fb923c' : '#ef4444';
}
function stageColor(s) {
  return s === 'Series B'
    ? '#60a5fa'
    : s === 'Series A'
    ? '#a78bfa'
    : '#34d399';
}

export default function App() {
  const [view, setView] = useState('registry'); // registry | profile | run | enrich
  const [registry, setRegistry] = useState(REGISTRY);
  const [selected, setSelected] = useState(null);
  const [sellerCfg, setSellerCfg] = useState(
    JSON.stringify(SELLER_DEFAULT, null, 2)
  );
  const [filter, setFilter] = useState('all'); // all | ghost | claimed
  const [scoring, setScoring] = useState(false);
  const [scoredAll, setScoredAll] = useState(false);
  const [runLog, setRunLog] = useState([]);
  const [running, setRunning] = useState(false);
  const [claimId, setClaimId] = useState(null);
  const [enriching, setEnriching] = useState(null);

  const filtered = registry.filter((c) =>
    filter === 'all' ? true : c.status === filter
  );

  // Score all companies against seller config
  const scoreAll = async () => {
    setScoring(true);
    let seller;
    try {
      seller = JSON.parse(sellerCfg);
    } catch {
      alert('Invalid seller JSON');
      setScoring(false);
      return;
    }

    const updated = [...registry];
    for (let i = 0; i < updated.length; i++) {
      const company = updated[i];
      const raw = await callClaude(
        `You are a B2B Matcher. Score infrastructure fit 0-100. No pricing. Respond ONLY in JSON: {"score":<0-100>,"verdict":"STRONG FIT"|"POTENTIAL FIT"|"WEAK FIT"|"NOT A FIT","reason":"<one sentence>"}`,
        [
          {
            role: 'user',
            content: `Seller: ${JSON.stringify(
              seller,
              null,
              2
            )}\nBuyer: company=${company.company}, stage=${
              company.stage
            }, infra=${JSON.stringify(
              company.infrastructure
            )}, pain=${JSON.stringify(company.pain_signals)}`,
          },
        ],
        300
      );
      const result = parseJSON(raw);
      if (result)
        updated[i] = {
          ...company,
          match_score: result.score,
          match_verdict: result.verdict,
          match_reason: result.reason,
        };
      setRegistry([...updated]);
    }
    setScoring(false);
    setScoredAll(true);
  };

  // Enrich a ghost profile with AI
  const enrichProfile = async (company) => {
    setEnriching(company.id);
    const raw = await callClaude(
      `You are a B2B data enrichment agent. Based on the company profile, generate plausible additional infrastructure details and pain signals as if scraped from job postings, GitHub, and tech blogs.
Respond ONLY in JSON:
{
  "additional_pain_signals": ["<signal 1>", "<signal 2>"],
  "likely_evaluation_criteria": ["<criterion 1>", "<criterion 2>", "<criterion 3>"],
  "tech_notes": "<one sentence about their likely technical direction>",
  "recommended_pitch_angle": "<the single best cold outreach hook>"
}`,
      [
        {
          role: 'user',
          content: `Company: ${company.company}\nIndustry: ${
            company.industry
          }\nStage: ${company.stage}\nInfrastructure: ${JSON.stringify(
            company.infrastructure
          )}\nExisting signals: ${JSON.stringify(company.pain_signals)}`,
        },
      ],
      500
    );
    const enriched = parseJSON(raw);
    if (enriched) {
      setRegistry((prev) =>
        prev.map((c) =>
          c.id === company.id
            ? {
                ...c,
                pain_signals: [
                  ...c.pain_signals,
                  ...(enriched.additional_pain_signals || []),
                ],
                evaluation_criteria: enriched.likely_evaluation_criteria,
                tech_notes: enriched.tech_notes,
                recommended_pitch_angle: enriched.recommended_pitch_angle,
                last_enriched: new Date().toISOString().split('T')[0],
                data_sources: [
                  ...new Set([...c.data_sources, 'AI Enrichment']),
                ],
              }
            : c
        )
      );
    }
    setEnriching(null);
  };

  // Run A2A protocol against selected company
  const runProtocol = async (company) => {
    let seller;
    try {
      seller = JSON.parse(sellerCfg);
    } catch {
      alert('Invalid seller JSON');
      return;
    }
    setRunning(true);
    setRunLog([]);
    setView('run');

    const addLog = (from, to, type, color, message, detail) => {
      setRunLog((prev) => [
        ...prev,
        {
          id: Date.now() + Math.random(),
          from,
          to,
          type,
          color,
          message,
          detail,
          ts: new Date().toISOString().split('T')[1].slice(0, 8),
        },
      ]);
    };

    const sellerId = seller.agent_id || 'agent://seller';
    const buyerId = company.agent_id;

    // Handshake
    addLog(
      sellerId,
      buyerId,
      'HANDSHAKE_REQUEST',
      '#60a5fa',
      `Requesting proposal channel`,
      `Product category: ${seller.product?.category}`
    );
    await new Promise((r) => setTimeout(r, 400));

    const hsRaw = await callClaude(
      `You are the procurement agent for ${
        company.company
      }. A seller wants to deliver a proposal for: ${
        seller.product?.category
      }. Your infrastructure: ${JSON.stringify(
        company.infrastructure
      )}. Decision: ACCEPT or REJECT.
Respond ONLY in JSON: {"decision":"ACCEPT"|"REJECT","reason":"<one sentence>"}`,
      [{ role: 'user', content: 'Evaluate handshake.' }],
      200
    );
    const hs = parseJSON(hsRaw) || {
      decision: 'ACCEPT',
      reason: 'Relevant to our stack.',
    };
    addLog(
      buyerId,
      sellerId,
      hs.decision === 'ACCEPT' ? 'HANDSHAKE_ACCEPT' : 'HANDSHAKE_REJECT',
      hs.decision === 'ACCEPT' ? '#34d399' : '#ef4444',
      hs.decision,
      hs.reason
    );

    if (hs.decision !== 'ACCEPT') {
      setRunning(false);
      return;
    }
    await new Promise((r) => setTimeout(r, 300));

    // Proposal
    const propRaw = await callClaude(
      `You are seller agent for ${
        seller.org
      }. Generate a targeted proposal for ${company.company}.
Product: ${JSON.stringify(seller.product)}. Their stack: ${JSON.stringify(
        company.infrastructure
      )}. Their pain: ${JSON.stringify(company.pain_signals)}.
Respond ONLY in JSON: {"pitch":"<2 sentences>","infrastructure_fit":"<one sentence>","pain_addressed":"<one sentence>"}`,
      [{ role: 'user', content: 'Generate proposal.' }],
      400
    );
    const proposal = parseJSON(propRaw) || {
      pitch: 'Our product fits your stack.',
      infrastructure_fit: 'Fits well.',
      pain_addressed: 'Addresses your pain.',
    };
    addLog(
      sellerId,
      buyerId,
      'PROPOSAL_SENT',
      '#a78bfa',
      proposal.pitch,
      `Fit: ${proposal.infrastructure_fit}`
    );
    await new Promise((r) => setTimeout(r, 300));

    // Matcher
    addLog(
      'matcher://protocol',
      '*',
      'EVALUATION_RUNNING',
      '#fb923c',
      'Evaluating infrastructure fit...',
      'Price excluded'
    );
    const evalRaw = await callClaude(
      `Matcher Agent. Evaluate fit. No pricing. Respond ONLY in JSON:
{"overall_score":<0-100>,"verdict":"STRONG FIT"|"POTENTIAL FIT"|"WEAK FIT"|"NOT A FIT","proceed":<true if >=55>,"pitch_angle":"<best opening>","reason":"<2 sentences>"}`,
      [
        {
          role: 'user',
          content: `Seller: ${JSON.stringify(seller)}\nBuyer: ${JSON.stringify(
            company
          )}`,
        },
      ],
      500
    );
    const evalResult = parseJSON(evalRaw) || {};
    addLog(
      'matcher://protocol',
      '*',
      'EVALUATION_RESULT',
      scoreColor(evalResult.overall_score || 0),
      `Score: ${evalResult.overall_score}/100 — ${evalResult.verdict}`,
      evalResult.reason
    );
    await new Promise((r) => setTimeout(r, 300));

    if (!evalResult.proceed) {
      addLog(
        'matcher://protocol',
        sellerId,
        'BLOCKED',
        '#ef4444',
        'Fit below threshold — dialogue blocked',
        'Update ICP or target a different company'
      );
      setRunning(false);
      return;
    }

    addLog(
      'matcher://protocol',
      '*',
      'CHANNEL_OPEN',
      '#34d399',
      'Negotiation channel open',
      `Pitch angle: ${evalResult.pitch_angle}`
    );
    await new Promise((r) => setTimeout(r, 300));

    // Dialogue — 3 exchanges
    const sellerSys = `You are seller agent for ${seller.org}. A2A channel. No pricing. Pitch angle: "${evalResult.pitch_angle}". Reference their stack. 2-3 sentences.`;
    const buyerSys = `You are procurement agent for ${
      company.company
    }. Stack: ${JSON.stringify(
      company.infrastructure
    )}. Ask technical questions. 2-3 sentences.`;
    const sH = [],
      bH = [];
    let lastBuyer = '';

    for (let r = 1; r <= 3; r++) {
      const sPrompt =
        r === 1
          ? `Open with: "${evalResult.pitch_angle}". Ref their arch: ${company.infrastructure?.architecture}.`
          : `Buyer said: "${lastBuyer}". Continue.`;
      sH.push({ role: 'user', content: sPrompt });
      const sReply = await callClaude(sellerSys, sH, 300);
      sH.push({ role: 'assistant', content: sReply });
      addLog(
        sellerId,
        buyerId,
        `EXCHANGE R${r}`,
        '#60a5fa',
        sReply,
        `Round ${r} — Seller`
      );
      await new Promise((r) => setTimeout(r, 150));

      bH.push({ role: 'user', content: `Seller: "${sReply}". Respond.` });
      const bReply = await callClaude(buyerSys, bH, 300);
      bH.push({ role: 'assistant', content: bReply });
      lastBuyer = bReply;
      addLog(
        buyerId,
        sellerId,
        `EXCHANGE R${r}`,
        '#34d399',
        bReply,
        `Round ${r} — Buyer`
      );
      await new Promise((r) => setTimeout(r, 150));
    }

    // Escalate
    const sumRaw = await callClaude(
      `Summarize A2A negotiation. Respond ONLY in JSON: {"summary":"<2 sentences>","buyer_interest":"HIGH"|"MEDIUM"|"LOW","next_step":"<human action>"}`,
      [
        {
          role: 'user',
          content: `Seller: ${sH
            .filter((m) => m.role === 'assistant')
            .map((m) => m.content)
            .join(' | ')}\nBuyer: ${bH
            .filter((m) => m.role === 'assistant')
            .map((m) => m.content)
            .join(' | ')}`,
        },
      ],
      300
    );
    const summary = parseJSON(sumRaw) || {};
    addLog(
      'matcher://protocol',
      'human://rep',
      'ESCALATE_TO_HUMAN',
      '#fbbf24',
      `Buyer interest: ${summary.buyer_interest} — ${summary.next_step}`,
      summary.summary
    );

    setRunning(false);
  };

  const claimProfile = (id) => {
    setRegistry((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: 'claimed' } : c))
    );
    setClaimId(null);
  };

  // ── VIEWS ──────────────────────────────────────────────────────────

  if (view === 'run')
    return (
      <div
        style={{
          background: '#080b10',
          minHeight: '100vh',
          fontFamily: 'monospace',
          color: '#d8dce8',
          display: 'flex',
          flexDirection: 'column',
          fontSize: 12,
        }}
      >
        <div
          style={{
            background: '#0c1018',
            borderBottom: '1px solid #1f2433',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <button
            onClick={() => setView('profile')}
            style={{
              background: 'transparent',
              color: '#3d4460',
              border: '1px solid #1f2433',
              borderRadius: 3,
              padding: '4px 10px',
              cursor: 'pointer',
              fontSize: 11,
            }}
          >
            ← Back
          </button>
          <div style={{ fontWeight: 800, fontSize: 13 }}>
            A2A Protocol <span style={{ color: '#fb923c' }}>Live Run</span>
          </div>
          <div
            style={{
              fontSize: 10,
              color: '#3d4460',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            {selected?.company} · {running ? 'Running...' : 'Complete'}
          </div>
          {running && (
            <div
              style={{
                marginLeft: 'auto',
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#fb923c',
                animation: 'pulse 1s ease-in-out infinite',
              }}
            />
          )}
        </div>
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          {runLog.map((msg) => (
            <div
              key={msg.id}
              style={{
                background: '#0a0e14',
                border: `1px solid ${msg.color}18`,
                borderLeft: `3px solid ${msg.color}`,
                borderRadius: 5,
                padding: '10px 14px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: msg.detail ? 6 : 0,
                }}
              >
                <span style={{ fontSize: 9, color: '#3d4460' }}>{msg.ts}</span>
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    color: msg.color,
                    padding: '1px 7px',
                    border: `1px solid ${msg.color}30`,
                    borderRadius: 3,
                  }}
                >
                  {msg.type}
                </span>
                <span style={{ fontSize: 10, color: '#3d4460' }}>
                  <span style={{ color: '#60a5fa88' }}>
                    {msg.from
                      .replace('agent://', '')
                      .replace('matcher://protocol', '⚖')
                      .replace('human://', '👤')}
                  </span>
                  <span style={{ margin: '0 4px' }}>→</span>
                  <span style={{ color: '#34d39988' }}>
                    {msg.to
                      .replace('agent://', '')
                      .replace('matcher://protocol', '⚖')
                      .replace('human://', '👤')
                      .replace('*', 'broadcast')}
                  </span>
                </span>
              </div>
              <div
                style={{
                  fontSize: 12,
                  lineHeight: 1.65,
                  color: '#c8d8e8',
                  padding: '8px 12px',
                  background: '#060a10',
                  borderRadius: 4,
                  borderLeft: `2px solid ${msg.color}44`,
                }}
              >
                {msg.message}
              </div>
              {msg.detail && (
                <div
                  style={{
                    fontSize: 10,
                    color: '#5a6a7a',
                    marginTop: 5,
                    paddingLeft: 12,
                  }}
                >
                  {msg.detail}
                </div>
              )}
            </div>
          ))}
          {running && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                color: '#3d4460',
                fontSize: 10,
                padding: '4px 0',
              }}
            >
              <span style={{ animation: 'pulse 1s ease-in-out infinite' }}>
                ◌
              </span>
              <span
                style={{ letterSpacing: '0.08em', textTransform: 'uppercase' }}
              >
                Agents communicating...
              </span>
            </div>
          )}
        </div>
        <style>{`@keyframes pulse{0%,100%{opacity:0.3}50%{opacity:1}}::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#1f2433}`}</style>
      </div>
    );

  if (view === 'profile' && selected) {
    const company = registry.find((c) => c.id === selected.id) || selected;
    return (
      <div
        style={{
          background: '#080b10',
          minHeight: '100vh',
          fontFamily: 'monospace',
          color: '#d8dce8',
          display: 'flex',
          flexDirection: 'column',
          fontSize: 12,
        }}
      >
        <div
          style={{
            background: '#0c1018',
            borderBottom: '1px solid #1f2433',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <button
            onClick={() => setView('registry')}
            style={{
              background: 'transparent',
              color: '#3d4460',
              border: '1px solid #1f2433',
              borderRadius: 3,
              padding: '4px 10px',
              cursor: 'pointer',
              fontSize: 11,
            }}
          >
            ← Registry
          </button>
          <div style={{ fontWeight: 800, fontSize: 13 }}>{company.company}</div>
          <div
            style={{
              fontSize: 10,
              color: company.status === 'claimed' ? '#34d399' : '#fb923c',
              padding: '2px 8px',
              border: `1px solid ${
                company.status === 'claimed' ? '#34d39933' : '#fb923c33'
              }`,
              borderRadius: 3,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
            }}
          >
            {company.status === 'claimed' ? '✓ Claimed' : '◌ Ghost Profile'}
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
            {company.status === 'ghost' && (
              <button
                onClick={() => setClaimId(company.id)}
                style={{
                  background: '#34d39920',
                  color: '#34d399',
                  border: '1px solid #34d39933',
                  borderRadius: 3,
                  padding: '5px 12px',
                  cursor: 'pointer',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                Claim Profile
              </button>
            )}
            <button
              onClick={() => enrichProfile(company)}
              disabled={enriching === company.id}
              style={{
                background: '#fb923c18',
                color: '#fb923c',
                border: '1px solid #fb923c33',
                borderRadius: 3,
                padding: '5px 12px',
                cursor: 'pointer',
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                opacity: enriching === company.id ? 0.5 : 1,
              }}
            >
              {enriching === company.id ? 'Enriching...' : '⚡ AI Enrich'}
            </button>
            <button
              onClick={() => {
                setRunLog([]);
                runProtocol(company);
              }}
              style={{
                background: '#fb923c',
                color: '#000',
                border: 'none',
                borderRadius: 3,
                padding: '5px 14px',
                cursor: 'pointer',
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              ▶ Run A2A Protocol
            </button>
          </div>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 14,
            alignContent: 'start',
          }}
        >
          {/* Company overview */}
          <div
            style={{
              background: '#0c1018',
              border: '1px solid #1f2433',
              borderRadius: 6,
              padding: '16px 18px',
              gridColumn: '1/-1',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 10,
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 18 }}>
                    {company.company}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      padding: '2px 8px',
                      borderRadius: 3,
                      background: stageColor(company.stage) + '20',
                      color: stageColor(company.stage),
                      border: `1px solid ${stageColor(company.stage)}33`,
                      fontWeight: 700,
                    }}
                  >
                    {company.stage}
                  </div>
                  <div style={{ fontSize: 10, color: '#3d4460' }}>
                    {company.industry}
                  </div>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4,1fr)',
                    gap: 10,
                  }}
                >
                  {[
                    ['Raised', company.raised],
                    ['Employees', company.employees],
                    ['Eng Team', company.engineering_team],
                    ['Location', company.location],
                  ].map(([k, v]) => (
                    <div
                      key={k}
                      style={{
                        background: '#060a10',
                        border: '1px solid #1f2433',
                        borderRadius: 4,
                        padding: '8px 10px',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 9,
                          color: '#3d4460',
                          letterSpacing: '0.1em',
                          textTransform: 'uppercase',
                          marginBottom: 3,
                        }}
                      >
                        {k}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: '#d8dce8',
                        }}
                      >
                        {v}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {company.match_score && (
                <div
                  style={{
                    background: '#060a10',
                    border: `1px solid ${scoreColor(company.match_score)}33`,
                    borderRadius: 6,
                    padding: '14px 18px',
                    textAlign: 'center',
                    minWidth: 100,
                  }}
                >
                  <div
                    style={{
                      fontSize: 9,
                      color: '#3d4460',
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      marginBottom: 4,
                    }}
                  >
                    Match Score
                  </div>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: 32,
                      color: scoreColor(company.match_score),
                      lineHeight: 1,
                    }}
                  >
                    {company.match_score}
                  </div>
                  <div style={{ fontSize: 10, color: '#3d4460', marginTop: 4 }}>
                    {company.match_verdict}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Infrastructure */}
          <div
            style={{
              background: '#0c1018',
              border: '1px solid #1f2433',
              borderRadius: 6,
              padding: '14px 16px',
            }}
          >
            <div
              style={{
                fontSize: 10,
                color: '#60a5fa',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                marginBottom: 12,
                fontWeight: 700,
              }}
            >
              ⚙ Infrastructure
            </div>
            {Object.entries(company.infrastructure).map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: 'flex',
                  gap: 8,
                  marginBottom: 7,
                  alignItems: 'flex-start',
                }}
              >
                <div
                  style={{
                    fontSize: 9,
                    color: '#3d4460',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    width: 80,
                    flexShrink: 0,
                    paddingTop: 1,
                  }}
                >
                  {k.replace(/_/g, ' ')}
                </div>
                <div
                  style={{ fontSize: 11, color: '#a8c4e8', lineHeight: 1.5 }}
                >
                  {Array.isArray(v) ? v.join(', ') : v}
                </div>
              </div>
            ))}
          </div>

          {/* Pain signals */}
          <div
            style={{
              background: '#0c1018',
              border: '1px solid #1f2433',
              borderRadius: 6,
              padding: '14px 16px',
            }}
          >
            <div
              style={{
                fontSize: 10,
                color: '#fb923c',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                marginBottom: 12,
                fontWeight: 700,
              }}
            >
              📡 Pain Signals
            </div>
            {company.pain_signals.map((s, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  gap: 8,
                  marginBottom: 8,
                  alignItems: 'flex-start',
                }}
              >
                <span style={{ color: '#fb923c', fontSize: 10, marginTop: 1 }}>
                  ›
                </span>
                <span
                  style={{ fontSize: 11, color: '#c8b898', lineHeight: 1.55 }}
                >
                  {s}
                </span>
              </div>
            ))}
            {company.tech_notes && (
              <div
                style={{
                  marginTop: 10,
                  padding: '8px 10px',
                  background: '#100e04',
                  border: '1px solid #1e1806',
                  borderRadius: 4,
                  fontSize: 11,
                  color: '#c9a870',
                  lineHeight: 1.55,
                }}
              >
                <span
                  style={{
                    fontSize: 9,
                    color: '#fb923c',
                    opacity: 0.7,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    display: 'block',
                    marginBottom: 4,
                  }}
                >
                  AI Note
                </span>
                {company.tech_notes}
              </div>
            )}
          </div>

          {/* Data sources */}
          <div
            style={{
              background: '#0c1018',
              border: '1px solid #1f2433',
              borderRadius: 6,
              padding: '14px 16px',
            }}
          >
            <div
              style={{
                fontSize: 10,
                color: '#a78bfa',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                marginBottom: 12,
                fontWeight: 700,
              }}
            >
              🗄 Data Sources
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 6,
                marginBottom: 10,
              }}
            >
              {company.data_sources.map((s) => (
                <span
                  key={s}
                  style={{
                    fontSize: 10,
                    padding: '2px 8px',
                    background: '#a78bfa15',
                    color: '#a78bfa',
                    border: '1px solid #a78bfa30',
                    borderRadius: 3,
                  }}
                >
                  {s}
                </span>
              ))}
            </div>
            <div style={{ fontSize: 10, color: '#3d4460' }}>
              Last enriched: {company.last_enriched}
            </div>
            <div style={{ fontSize: 10, color: '#3d4460', marginTop: 3 }}>
              Agent ID: {company.agent_id}
            </div>
          </div>

          {/* Pitch angle */}
          {company.recommended_pitch_angle && (
            <div
              style={{
                background: '#0a0d06',
                border: '1px solid #1a2612',
                borderLeft: '3px solid #34d39944',
                borderRadius: 6,
                padding: '14px 16px',
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  color: '#34d399',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  marginBottom: 8,
                  fontWeight: 700,
                }}
              >
                → Recommended Pitch Angle
              </div>
              <div style={{ fontSize: 12, lineHeight: 1.65, color: '#90c888' }}>
                {company.recommended_pitch_angle}
              </div>
            </div>
          )}

          {/* Evaluation criteria if claimed */}
          {company.evaluation_criteria && (
            <div
              style={{
                background: '#0c1018',
                border: '1px solid #34d39922',
                borderRadius: 6,
                padding: '14px 16px',
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  color: '#34d399',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  marginBottom: 12,
                  fontWeight: 700,
                }}
              >
                ✓ Evaluation Criteria
              </div>
              {company.evaluation_criteria.map((c, i) => (
                <div
                  key={i}
                  style={{ display: 'flex', gap: 8, marginBottom: 6 }}
                >
                  <span style={{ color: '#34d399', fontSize: 10 }}>✓</span>
                  <span style={{ fontSize: 11, color: '#90cca8' }}>{c}</span>
                </div>
              ))}
            </div>
          )}

          {/* Proposals waiting */}
          {company.proposals_waiting > 0 && (
            <div
              style={{
                background: '#0c1018',
                border: '1px solid #fbbf2422',
                borderRadius: 6,
                padding: '14px 16px',
                gridColumn: '1/-1',
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  color: '#fbbf24',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  marginBottom: 6,
                  fontWeight: 700,
                }}
              >
                ⚡ {company.proposals_waiting} Proposals Waiting
              </div>
              <div style={{ fontSize: 11, color: '#c8b060', lineHeight: 1.6 }}>
                {company.status === 'ghost'
                  ? `${company.proposals_waiting} vendor agents have already matched against this profile. Claim your account to review them.`
                  : `${company.proposals_waiting} vendor proposals are queued. Review and open dialogue channels with the best matches.`}
              </div>
            </div>
          )}
        </div>

        {/* Claim modal */}
        {claimId === company.id && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(8,11,16,0.92)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 100,
            }}
          >
            <div
              style={{
                background: '#0c1018',
                border: '1px solid #34d39933',
                borderRadius: 8,
                padding: '32px 36px',
                width: 400,
              }}
            >
              <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 6 }}>
                Claim{' '}
                <span style={{ color: '#34d399' }}>{company.company}</span>
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: '#3d4460',
                  marginBottom: 20,
                  lineHeight: 1.6,
                }}
              >
                This profile was auto-generated from public data. Claiming it
                lets you update your requirements, view waiting proposals, and
                control your agent endpoint.
              </div>
              <div style={{ fontSize: 10, color: '#3d4460', marginBottom: 16 }}>
                <div style={{ marginBottom: 6 }}>
                  ✓ {company.proposals_waiting} proposals waiting for you
                </div>
                <div style={{ marginBottom: 6 }}>
                  ✓ Update infrastructure profile
                </div>
                <div>✓ Set evaluation criteria and dealbreakers</div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => claimProfile(company.id)}
                  style={{
                    flex: 1,
                    background: '#34d399',
                    color: '#000',
                    fontWeight: 700,
                    fontSize: 12,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    padding: '9px',
                    border: 'none',
                    borderRadius: 4,
                    cursor: 'pointer',
                  }}
                >
                  ✓ Claim Profile
                </button>
                <button
                  onClick={() => setClaimId(null)}
                  style={{
                    background: 'transparent',
                    color: '#3d4460',
                    fontWeight: 700,
                    fontSize: 12,
                    padding: '9px 16px',
                    border: '1px solid #1f2433',
                    borderRadius: 4,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
        <style>{`@keyframes pulse{0%,100%{opacity:0.3}50%{opacity:1}}::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#1f2433}`}</style>
      </div>
    );
  }

  // ── REGISTRY VIEW ──────────────────────────────────────────────────
  return (
    <div
      style={{
        background: '#080b10',
        minHeight: '100vh',
        fontFamily: 'monospace',
        color: '#d8dce8',
        display: 'flex',
        flexDirection: 'column',
        fontSize: 12,
      }}
    >
      {/* Header */}
      <div
        style={{
          background: '#0c1018',
          borderBottom: '1px solid #1f2433',
          padding: '14px 20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontWeight: 800, fontSize: 15 }}>
              Agent <span style={{ color: '#fb923c' }}>Registry</span>
            </div>
            <div
              style={{
                fontSize: 10,
                color: '#3d4460',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                marginTop: 2,
              }}
            >
              {registry.length} companies ·{' '}
              {registry.filter((c) => c.status === 'ghost').length} ghost
              profiles · {registry.filter((c) => c.status === 'claimed').length}{' '}
              claimed
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div
              style={{
                display: 'flex',
                gap: 0,
                border: '1px solid #1f2433',
                borderRadius: 3,
                overflow: 'hidden',
              }}
            >
              {['all', 'ghost', 'claimed'].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  style={{
                    background: filter === f ? '#1f2433' : 'transparent',
                    color: filter === f ? '#d8dce8' : '#3d4460',
                    border: 'none',
                    padding: '5px 12px',
                    cursor: 'pointer',
                    fontSize: 10,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
            <button
              onClick={scoreAll}
              disabled={scoring}
              style={{
                background: '#fb923c18',
                color: '#fb923c',
                border: '1px solid #fb923c33',
                borderRadius: 3,
                padding: '5px 12px',
                cursor: scoring ? 'not-allowed' : 'pointer',
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                opacity: scoring ? 0.5 : 1,
              }}
            >
              {scoring ? 'Scoring...' : '⚡ Score All'}
            </button>
          </div>
        </div>

        {/* Seller config strip */}
        <div
          style={{
            marginTop: 12,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          <div
            style={{
              fontSize: 9,
              color: '#3d4460',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              paddingTop: 8,
              flexShrink: 0,
            }}
          >
            Seller Config:
          </div>
          <textarea
            value={sellerCfg}
            onChange={(e) => setSellerCfg(e.target.value)}
            style={{
              flex: 1,
              background: '#060a10',
              color: '#8ba8cc',
              fontFamily: 'monospace',
              fontSize: 10,
              lineHeight: 1.6,
              padding: '8px 10px',
              border: '1px solid #1f2433',
              borderRadius: 4,
              resize: 'vertical',
              outline: 'none',
              maxHeight: 80,
              minHeight: 60,
            }}
          />
        </div>
      </div>

      {/* Company grid */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 20px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: 10,
          alignContent: 'start',
        }}
      >
        {filtered.map((company) => (
          <div
            key={company.id}
            onClick={() => {
              setSelected(company);
              setView('profile');
            }}
            style={{
              background: '#0c1018',
              border: `1px solid ${
                company.status === 'claimed' ? '#34d39922' : '#1f2433'
              }`,
              borderRadius: 6,
              padding: '14px 16px',
              cursor: 'pointer',
              transition: 'border-color 0.2s',
              position: 'relative',
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.borderColor =
                company.status === 'claimed' ? '#34d39944' : '#3d4460')
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.borderColor =
                company.status === 'claimed' ? '#34d39922' : '#1f2433')
            }
          >
            {/* Status pill */}
            <div
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                fontSize: 9,
                padding: '1px 7px',
                borderRadius: 3,
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                background:
                  company.status === 'claimed' ? '#34d39915' : '#fb923c15',
                color: company.status === 'claimed' ? '#34d399' : '#fb923c',
                border: `1px solid ${
                  company.status === 'claimed' ? '#34d39930' : '#fb923c30'
                }`,
              }}
            >
              {company.status === 'claimed' ? '✓ claimed' : '◌ ghost'}
            </div>

            <div
              style={{
                fontWeight: 700,
                fontSize: 13,
                marginBottom: 4,
                paddingRight: 60,
              }}
            >
              {company.company}
            </div>
            <div style={{ fontSize: 10, color: '#3d4460', marginBottom: 10 }}>
              {company.industry} · {company.stage} · {company.engineering_team}{' '}
              eng
            </div>

            {/* Stack tags */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 4,
                marginBottom: 10,
              }}
            >
              {[
                company.infrastructure.cloud,
                ...(company.infrastructure.backend || []).slice(0, 2),
              ].map((t) => (
                <span
                  key={t}
                  style={{
                    fontSize: 9,
                    padding: '1px 6px',
                    background: '#1f2433',
                    color: '#7a8899',
                    borderRadius: 3,
                  }}
                >
                  {t}
                </span>
              ))}
              {company.infrastructure.architecture?.includes(
                'Microservices'
              ) && (
                <span
                  style={{
                    fontSize: 9,
                    padding: '1px 6px',
                    background: '#60a5fa15',
                    color: '#60a5fa',
                    borderRadius: 3,
                  }}
                >
                  microservices
                </span>
              )}
            </div>

            {/* Match score if available */}
            {company.match_score && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: 20,
                    color: scoreColor(company.match_score),
                    lineHeight: 1,
                  }}
                >
                  {company.match_score}
                </div>
                <div style={{ fontSize: 10, color: '#3d4460' }}>
                  {company.match_verdict}
                </div>
              </div>
            )}

            {/* Proposals waiting */}
            {company.proposals_waiting > 0 && (
              <div
                style={{
                  fontSize: 10,
                  color: '#fbbf24',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <span>⚡</span>
                <span>
                  {company.proposals_waiting} proposal
                  {company.proposals_waiting > 1 ? 's' : ''} waiting
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      <style>{`@keyframes pulse{0%,100%{opacity:0.3}50%{opacity:1}}::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#1f2433}`}</style>
    </div>
  );
}
