// DashboardApp — main application shell and all modules
const DashboardApp = (() => {
  let data = null;
  let activeModule = 'overview';
  let charts = {};

  const MODULES = [
    { id: 'overview',    icon: '⚡', label: 'Overview' },
    { id: 'goals',       icon: '🎯', label: 'Goals' },
    { id: 'portfolio',   icon: '💼', label: 'Portfolio' },
    { id: 'projections', icon: '📈', label: 'Projections' },
    { id: 'sips',        icon: '🔄', label: 'SIP Planner' },
    { id: 'retirement',  icon: '🌅', label: 'Retirement' },
    { id: 'insights',    icon: '💡', label: 'Insights' },
    { id: 'settings',    icon: '⚙️', label: 'Settings' },
  ];

  const init = (container, appData) => {
    data = appData;
    activeModule = data.lastActiveModule || 'overview';
    render(container);
  };

  const render = (container) => {
    const profile = data.profile || {};
    const score = CalcEngine.healthScore(data);
    container.innerHTML = `
      <div class="app-shell">
        <aside class="app-sidebar">
          <div class="app-logo">
            <div class="app-logo-mark">W</div>
            <div class="app-logo-text">
              <span class="app-logo-name">WealthPath</span>
              <span class="app-logo-sub">Personal Finance</span>
            </div>
          </div>
          <div class="app-user">
            <div class="app-user-avatar">${(profile.name || 'U')[0].toUpperCase()}</div>
            <div class="app-user-info">
              <div class="app-user-name">${profile.name || 'User'}</div>
              <div class="app-user-meta">Age ${profile.currentAge || '—'} · Retire ${profile.retirementAge || '—'}</div>
            </div>
            <div class="app-health-badge ${getScoreClass(score)}" title="Health Score">
              ${score}
            </div>
          </div>
          <nav class="app-nav">
            ${MODULES.map(m => `
              <button class="app-nav-item ${m.id === activeModule ? 'active' : ''}"
                onclick="DashboardApp.navigate('${m.id}')">
                <span class="nav-icon">${m.icon}</span>
                <span class="nav-label">${m.label}</span>
                ${m.id === 'insights' ? `<span class="nav-badge">${getInsightCount()}</span>` : ''}
              </button>
            `).join('')}
          </nav>
          <div class="app-sidebar-footer">
            <button class="sidebar-action" onclick="DashboardApp.exportData()" title="Export data">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            </button>
            <button class="sidebar-action" onclick="DashboardApp.resetApp()" title="Reset / New plan">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1,4 1,10 7,10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></svg>
            </button>
          </div>
        </aside>
        <main class="app-main">
          <header class="app-header">
            <div class="app-header-left">
              <h2 class="app-page-title">${MODULES.find(m => m.id === activeModule)?.label || 'Overview'}</h2>
              <div class="app-breadcrumb">${profile.name || 'Your'} Financial Plan · ${new Date().getFullYear()}</div>
            </div>
            <div class="app-header-right">
              <div class="app-quick-stats">
                <div class="app-qstat">
                  <div class="app-qstat-val">${CalcEngine.fmt((data.portfolio || []).reduce((s, a) => s + (a.currentValueL || 0), 0))}</div>
                  <div class="app-qstat-label">Portfolio</div>
                </div>
                <div class="app-qstat">
                  <div class="app-qstat-val">${CalcEngine.fmtMonthly((data.sips || []).reduce((s, sip) => s + (sip.monthlyAmount || 0), 0))}</div>
                  <div class="app-qstat-label">Monthly SIP</div>
                </div>
                <div class="app-qstat">
                  <div class="app-qstat-val">${(data.goals || []).length}</div>
                  <div class="app-qstat-label">Goals</div>
                </div>
              </div>
            </div>
          </header>
          <div class="app-content" id="app-content">
            ${renderModule(activeModule)}
          </div>
        </main>
      </div>
    `;
    setTimeout(() => initCharts(), 100);
  };

  const renderModule = (id) => {
    switch (id) {
      case 'overview':    return renderOverview();
      case 'goals':       return renderGoals();
      case 'portfolio':   return renderPortfolio();
      case 'projections': return renderProjections();
      case 'sips':        return renderSIPs();
      case 'retirement':  return renderRetirement();
      case 'insights':    return renderInsights();
      case 'settings':    return renderSettings();
      default: return renderOverview();
    }
  };

  // ── OVERVIEW ──────────────────────────────────────────────────────
  const renderOverview = () => {
    const score = CalcEngine.healthScore(data);
    const totalPortfolio = (data.portfolio || []).reduce((s, a) => s + (a.currentValueL || 0), 0);
    const totalSIP = (data.sips || []).reduce((s, sip) => s + (sip.monthlyAmount || 0), 0);
    const profile = data.profile || {};
    const yearsLeft = (profile.retirementAge || 60) - (profile.currentAge || 30);
    const currentYear = new Date().getFullYear();
    const retYear = currentYear + yearsLeft;

    const goalAnalyses = (data.goals || []).map(g => ({
      goal: g,
      analysis: CalcEngine.analyzeGoal(g, data),
      type: OnboardingModule.GOAL_TYPES.find(t => t.value === g.type)
    }));

    return `
      <div class="module-overview">
        <!-- Score Hero -->
        <div class="overview-hero">
          <div class="score-widget">
            <div class="score-ring-wrap">
              <svg viewBox="0 0 140 140" class="score-ring">
                <circle cx="70" cy="70" r="58" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="10"/>
                <circle cx="70" cy="70" r="58" fill="none" stroke="${getScoreColor(score)}" stroke-width="10"
                  stroke-dasharray="364" stroke-dashoffset="${364 - (364 * score / 100)}"
                  stroke-linecap="round" transform="rotate(-90 70 70)"
                  style="transition: stroke-dashoffset 1.5s cubic-bezier(0.34,1.56,0.64,1)"/>
              </svg>
              <div class="score-center">
                <div class="score-num">${score}</div>
                <div class="score-lbl">Health</div>
              </div>
            </div>
            <div class="score-info">
              <div class="score-grade">${getScoreGrade(score)}</div>
              <div class="score-desc">${getScoreDesc(score)}</div>
            </div>
          </div>
          <div class="overview-key-stats">
            <div class="oks-card">
              <div class="oks-icon">💼</div>
              <div class="oks-body">
                <div class="oks-val">${CalcEngine.fmt(totalPortfolio)}</div>
                <div class="oks-label">Total Portfolio</div>
              </div>
            </div>
            <div class="oks-card">
              <div class="oks-icon">🔄</div>
              <div class="oks-body">
                <div class="oks-val">${CalcEngine.fmtMonthly(totalSIP)}</div>
                <div class="oks-label">Monthly Invested</div>
              </div>
            </div>
            <div class="oks-card">
              <div class="oks-icon">⏱️</div>
              <div class="oks-body">
                <div class="oks-val">${yearsLeft} yrs</div>
                <div class="oks-label">To Retirement (${retYear})</div>
              </div>
            </div>
            <div class="oks-card">
              <div class="oks-icon">📊</div>
              <div class="oks-body">
                <div class="oks-val">${Math.round((totalSIP / (profile.monthlyIncome || 1)) * 100)}%</div>
                <div class="oks-label">Savings Rate</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Goals Quick View -->
        <div class="overview-section">
          <div class="section-header">
            <h3>Goals at a Glance</h3>
            <button class="section-link" onclick="DashboardApp.navigate('goals')">View all →</button>
          </div>
          <div class="goals-quick-grid">
            ${goalAnalyses.slice(0, 4).map(({goal, analysis, type}) => `
              <div class="goal-quick-card" onclick="DashboardApp.navigate('goals')">
                <div class="gqc-top">
                  <div class="gqc-icon">${type?.icon || '⭐'}</div>
                  <div class="gqc-name">${goal.name || type?.label}</div>
                  <div class="gqc-year">${goal.targetYear}</div>
                </div>
                <div class="gqc-ring-row">
                  <svg viewBox="0 0 60 60" class="gqc-ring">
                    <circle cx="30" cy="30" r="24" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="5"/>
                    <circle cx="30" cy="30" r="24" fill="none" stroke="${analysis.progressPct >= 80 ? '#4ade80' : analysis.progressPct >= 40 ? 'var(--gold)' : '#f87171'}" stroke-width="5"
                      stroke-dasharray="150.8" stroke-dashoffset="${150.8 - (150.8 * analysis.progressPct / 100)}"
                      stroke-linecap="round" transform="rotate(-90 30 30)"/>
                  </svg>
                  <div class="gqc-pct">${Math.round(analysis.progressPct)}%</div>
                </div>
                <div class="gqc-target">Target: ${CalcEngine.fmt(analysis.targetL)}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Charts Row -->
        <div class="overview-charts-row">
          <div class="chart-card">
            <div class="chart-card-header">Asset Allocation</div>
            <div class="chart-wrap-sm"><canvas id="chart-allocation"></canvas></div>
          </div>
          <div class="chart-card">
            <div class="chart-card-header">Portfolio Growth Trajectory</div>
            <div class="chart-wrap-md"><canvas id="chart-growth"></canvas></div>
          </div>
        </div>

        <!-- Recent Activity / Next Actions -->
        <div class="overview-section">
          <div class="section-header"><h3>Recommended Actions</h3></div>
          <div class="actions-list">
            ${generateActions().map(a => `
              <div class="action-item priority-${a.priority}">
                <div class="action-icon">${a.icon}</div>
                <div class="action-body">
                  <div class="action-title">${a.title}</div>
                  <div class="action-desc">${a.desc}</div>
                </div>
                <div class="action-badge ${a.priority}">${a.priority}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  };

  // ── GOALS ─────────────────────────────────────────────────────────
  const renderGoals = () => {
    const goals = data.goals || [];
    const currentYear = new Date().getFullYear();
    return `
      <div class="module-goals">
        <div class="module-toolbar">
          <button class="btn-primary" onclick="DashboardApp.addGoal()">+ Add Goal</button>
        </div>
        ${goals.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">🎯</div>
            <h3>No goals yet</h3>
            <p>Add your first financial goal to start tracking progress</p>
            <button class="btn-primary" onclick="DashboardApp.addGoal()">Add a Goal</button>
          </div>
        ` : `
          <div class="goals-grid">
            ${goals.map(g => {
              const analysis = CalcEngine.analyzeGoal(g, data);
              const type = OnboardingModule.GOAL_TYPES.find(t => t.value === g.type);
              const yearsLeft = g.targetYear - currentYear;
              return `
              <div class="goal-card" id="goal-${g.id}">
                <div class="gc-header">
                  <div class="gc-icon-wrap">${type?.icon || '⭐'}</div>
                  <div class="gc-meta">
                    <div class="gc-name">${g.name || type?.label}</div>
                    <div class="gc-year">${yearsLeft > 0 ? `${yearsLeft} years away · ${g.targetYear}` : 'Goal year reached'}</div>
                  </div>
                  <div class="gc-actions">
                    <button class="icon-btn" onclick="DashboardApp.editGoal('${g.id}')" title="Edit">✏️</button>
                    <button class="icon-btn" onclick="DashboardApp.deleteGoal('${g.id}')" title="Delete">🗑️</button>
                  </div>
                </div>
                <div class="gc-body">
                  <div class="gc-ring-section">
                    <svg viewBox="0 0 100 100" class="gc-ring">
                      <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="8"/>
                      <circle cx="50" cy="50" r="40" fill="none"
                        stroke="${analysis.progressPct >= 80 ? '#4ade80' : analysis.progressPct >= 40 ? 'var(--gold)' : '#f87171'}"
                        stroke-width="8"
                        stroke-dasharray="251.3" stroke-dashoffset="${251.3 - (251.3 * analysis.progressPct / 100)}"
                        stroke-linecap="round" transform="rotate(-90 50 50)"
                        style="transition: stroke-dashoffset 1s ease"/>
                      <text x="50" y="45" text-anchor="middle" class="ring-pct-text">${Math.round(analysis.progressPct)}%</text>
                      <text x="50" y="60" text-anchor="middle" class="ring-sub-text">funded</text>
                    </svg>
                  </div>
                  <div class="gc-stats">
                    <div class="gc-stat">
                      <div class="gc-stat-label">Today's Value</div>
                      <div class="gc-stat-val">${CalcEngine.fmt(g.todayValueL)}</div>
                    </div>
                    <div class="gc-stat">
                      <div class="gc-stat-label">Inflated Target</div>
                      <div class="gc-stat-val accent">${CalcEngine.fmt(analysis.targetL)}</div>
                    </div>
                    <div class="gc-stat">
                      <div class="gc-stat-label">Currently Funded</div>
                      <div class="gc-stat-val ${analysis.funded >= analysis.targetL ? 'green' : 'amber'}">${CalcEngine.fmt(analysis.funded)}</div>
                    </div>
                    <div class="gc-stat">
                      <div class="gc-stat-label">Gap Remaining</div>
                      <div class="gc-stat-val ${analysis.gap <= 0 ? 'green' : 'red'}">${analysis.gap > 0 ? CalcEngine.fmt(analysis.gap) : '✓ Funded'}</div>
                    </div>
                    ${analysis.gap > 0 ? `
                      <div class="gc-stat full">
                        <div class="gc-stat-label">SIP Needed Today</div>
                        <div class="gc-stat-val">${CalcEngine.fmtMonthly(analysis.sipNeeded)}</div>
                      </div>
                    ` : ''}
                  </div>
                </div>
                <div class="gc-progress-bar">
                  <div class="gc-progress-fill ${analysis.progressPct >= 80 ? 'green' : analysis.progressPct >= 40 ? 'gold' : 'red'}"
                    style="width: ${Math.min(100, analysis.progressPct)}%"></div>
                </div>
              </div>
            `}).join('')}
          </div>
        `}
      </div>
    `;
  };

  // ── PORTFOLIO ─────────────────────────────────────────────────────
  const renderPortfolio = () => {
    const portfolio = data.portfolio || [];
    const total = portfolio.reduce((s, a) => s + (a.currentValueL || 0), 0);
    const byCategory = {};
    portfolio.forEach(a => {
      const type = OnboardingModule.ASSET_TYPES.find(t => t.value === a.type);
      const cat = type?.category || 'Other';
      if (!byCategory[cat]) byCategory[cat] = [];
      byCategory[cat].push(a);
    });

    return `
      <div class="module-portfolio">
        <div class="module-toolbar">
          <div class="portfolio-total-header">
            <span class="pt-label">Total Portfolio</span>
            <span class="pt-value">${CalcEngine.fmt(total)}</span>
          </div>
          <button class="btn-primary" onclick="DashboardApp.addAsset()">+ Add Asset</button>
        </div>
        <div class="portfolio-layout">
          <div class="portfolio-main">
            ${Object.entries(byCategory).map(([cat, assets]) => `
              <div class="portfolio-category">
                <div class="pc-header">${cat}</div>
                <div class="pc-assets">
                  ${assets.map(asset => {
                    const type = OnboardingModule.ASSET_TYPES.find(t => t.value === asset.type);
                    const returnRate = CalcEngine.getReturnRate(asset.type, data.settings);
                    const pct = total > 0 ? ((asset.currentValueL / total) * 100).toFixed(1) : 0;
                    const sip = (data.sips || []).find(s => s.assetId === asset.id);
                    return `
                    <div class="asset-row">
                      <div class="ar-icon">${type?.icon || '📁'}</div>
                      <div class="ar-info">
                        <div class="ar-name">${asset.name || type?.label}</div>
                        <div class="ar-type">${(returnRate * 100).toFixed(1)}% p.a. · ${pct}% of portfolio</div>
                      </div>
                      <div class="ar-value">${CalcEngine.fmt(asset.currentValueL || 0)}</div>
                      <div class="ar-sip">${sip ? `<span class="sip-tag">SIP ₹${sip.monthlyAmount?.toLocaleString('en-IN')}/m</span>` : ''}</div>
                      <div class="ar-actions">
                        <button class="icon-btn sm" onclick="DashboardApp.editAsset('${asset.id}')">✏️</button>
                        <button class="icon-btn sm" onclick="DashboardApp.deleteAsset('${asset.id}')">🗑️</button>
                      </div>
                    </div>
                  `}).join('')}
                </div>
              </div>
            `).join('')}
          </div>
          <div class="portfolio-sidebar">
            <div class="chart-card">
              <div class="chart-card-header">Allocation</div>
              <div class="chart-wrap-sm"><canvas id="chart-portfolio-donut"></canvas></div>
            </div>
            <div class="portfolio-stats-card">
              <div class="psc-row">
                <span>Asset Classes</span><strong>${new Set(portfolio.map(a=>a.type)).size}</strong>
              </div>
              <div class="psc-row">
                <span>Fixed / Debt</span>
                <strong>${CalcEngine.fmt(portfolio.filter(a=>['EPF','NPS','PPF','SSY','FD','DEBT'].includes(a.type)).reduce((s,a)=>s+(a.currentValueL||0),0))}</strong>
              </div>
              <div class="psc-row">
                <span>Market Linked</span>
                <strong>${CalcEngine.fmt(portfolio.filter(a=>['MF_EQUITY','MF_AGGRESSIVE','STOCKS'].includes(a.type)).reduce((s,a)=>s+(a.currentValueL||0),0))}</strong>
              </div>
              <div class="psc-row">
                <span>Alternatives</span>
                <strong>${CalcEngine.fmt(portfolio.filter(a=>['GOLD','REAL_ESTATE','CRYPTO'].includes(a.type)).reduce((s,a)=>s+(a.currentValueL||0),0))}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  // ── PROJECTIONS ───────────────────────────────────────────────────
  const renderProjections = () => {
    const profile = data.profile || {};
    const currentYear = new Date().getFullYear();
    const retYear = currentYear + (profile.retirementAge - profile.currentAge);
    const endYear = retYear + 10;

    return `
      <div class="module-projections">
        <div class="proj-controls">
          <div class="proj-legend">
            <span class="legend-dot blue"></span> Total Portfolio
            <span class="legend-dot gold"></span> Free Retirement Corpus
            <span class="legend-dot red dashed"></span> Target (SWR-based)
          </div>
          <div class="proj-options">
            <label class="toggle-label">
              <input type="checkbox" id="proj-show-goals" checked onchange="DashboardApp.refreshProjectionChart()">
              Show goal markers
            </label>
          </div>
        </div>
        <div class="chart-card full-width">
          <div class="chart-wrap-lg"><canvas id="chart-projections"></canvas></div>
        </div>
        <div class="proj-milestones">
          <h3>Key Milestones</h3>
          <div class="milestones-list">
            ${generateMilestones().map(m => `
              <div class="milestone">
                <div class="ms-year">${m.year}</div>
                <div class="ms-age">Age ${m.age}</div>
                <div class="ms-event">${m.event}</div>
                <div class="ms-value">${m.value}</div>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="proj-scenarios">
          <h3>Scenario Analysis</h3>
          <div class="scenarios-grid">
            ${[
              { label: 'Pessimistic', note: 'Returns 2% lower', factor: -0.02, color: '#f87171' },
              { label: 'Base Case', note: 'As planned', factor: 0, color: 'var(--gold)' },
              { label: 'Optimistic', note: 'Returns 2% higher', factor: 0.02, color: '#4ade80' },
            ].map(s => {
              const adj = getAdjustedProjection(s.factor);
              return `
                <div class="scenario-card" style="border-color: ${s.color}20">
                  <div class="sc-label" style="color: ${s.color}">${s.label}</div>
                  <div class="sc-note">${s.note}</div>
                  <div class="sc-value">${CalcEngine.fmt(adj)}</div>
                  <div class="sc-sub">Free corpus @ retirement</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  };

  // ── SIPS ──────────────────────────────────────────────────────────
  const renderSIPs = () => {
    const sips = data.sips || [];
    const totalMonthly = sips.reduce((s, sip) => s + (sip.monthlyAmount || 0), 0);
    const profile = data.profile || {};
    const yearsLeft = (profile.retirementAge || 60) - (profile.currentAge || 30);

    return `
      <div class="module-sips">
        <div class="sips-summary-row">
          <div class="sip-sum-card">
            <div class="ssc-val">${CalcEngine.fmtMonthly(totalMonthly)}</div>
            <div class="ssc-label">Current Monthly SIP</div>
          </div>
          <div class="sip-sum-card">
            <div class="ssc-val">${CalcEngine.fmtMonthly(totalMonthly * Math.pow(1.10, 5))}</div>
            <div class="ssc-label">After 5yr Step-Up</div>
          </div>
          <div class="sip-sum-card">
            <div class="ssc-val">${Math.round((totalMonthly / (profile.monthlyIncome || 1)) * 100)}%</div>
            <div class="ssc-label">Of Take-Home</div>
          </div>
          <div class="sip-sum-card">
            <div class="ssc-val">${CalcEngine.fmt(CalcEngine.fvSIP(totalMonthly, data.settings?.mfEquityReturn || 0.08, yearsLeft, 0.10))}</div>
            <div class="ssc-label">Projected Corpus</div>
          </div>
        </div>
        <div class="module-toolbar">
          <button class="btn-primary" onclick="DashboardApp.addSIP()">+ Add SIP</button>
        </div>
        ${sips.length === 0 ? `
          <div class="empty-state">
            <div class="empty-icon">🔄</div>
            <h3>No SIPs configured</h3>
            <p>Add your recurring investments to track their growth</p>
          </div>
        ` : `
          <div class="sips-table">
            <div class="st-header">
              <span>Asset</span><span>Monthly</span><span>Step-Up</span><span>In 5yr</span><span>Projected Corpus</span><span></span>
            </div>
            ${sips.map(sip => {
              const asset = (data.portfolio || []).find(a => a.id === sip.assetId);
              const type = OnboardingModule.ASSET_TYPES.find(t => t.value === asset?.type);
              const returnRate = CalcEngine.getReturnRate(asset?.type || 'MF_EQUITY', data.settings);
              const fiveYr = (sip.monthlyAmount || 0) * Math.pow(1 + (sip.stepUp || 0.10), 5);
              const corpus = CalcEngine.fvSIP(sip.monthlyAmount || 0, returnRate, yearsLeft, sip.stepUp || 0.10);
              return `
              <div class="st-row">
                <div class="st-asset">
                  <span class="st-icon">${type?.icon || '📁'}</span>
                  <span>${asset?.name || type?.label || 'Unknown'}</span>
                </div>
                <div class="st-val">₹${(sip.monthlyAmount || 0).toLocaleString('en-IN')}</div>
                <div class="st-stepup">${Math.round((sip.stepUp || 0) * 100)}% /yr</div>
                <div class="st-fiveyear">₹${Math.round(fiveYr).toLocaleString('en-IN')}</div>
                <div class="st-corpus">${CalcEngine.fmt(corpus)}</div>
                <div class="st-actions">
                  <button class="icon-btn sm" onclick="DashboardApp.editSIP('${sip.id}')">✏️</button>
                  <button class="icon-btn sm" onclick="DashboardApp.deleteSIP('${sip.id}')">🗑️</button>
                </div>
              </div>
            `}).join('')}
          </div>
          <div class="chart-card" style="margin-top:1.5rem">
            <div class="chart-card-header">SIP Growth Projection</div>
            <div class="chart-wrap-md"><canvas id="chart-sip-growth"></canvas></div>
          </div>
        `}
      </div>
    `;
  };

  // ── RETIREMENT ────────────────────────────────────────────────────
  const renderRetirement = () => {
    const profile = data.profile || {};
    const settings = data.settings || {};
    const currentYear = new Date().getFullYear();
    const retYear = currentYear + (profile.retirementAge - profile.currentAge);
    const yearsLeft = profile.retirementAge - profile.currentAge;
    const retGoal = (data.goals || []).find(g => g.type === 'RETIREMENT');
    const monthlyNeed = retGoal ? retGoal.todayValueL * 100000 : (profile.monthlyIncome || 600000) * 0.70;
    const inflatedNeed = monthlyNeed * Math.pow(1 + (settings.retirementInflation || 0.06), yearsLeft);
    const corpusNeeded = CalcEngine.retirementCorpus(inflatedNeed / 100000, settings.swr || 0.04);
    const currentTotal = (data.portfolio || []).reduce((s, a) => s + (a.currentValueL || 0), 0);
    const projectedTotal = currentTotal * Math.pow(1 + 0.08, yearsLeft);
    const coveragePct = Math.min(100, (projectedTotal / corpusNeeded) * 100);

    return `
      <div class="module-retirement">
        <div class="ret-hero">
          <div class="ret-hero-left">
            <div class="ret-year-badge">Retiring in ${retYear}</div>
            <h2>Your Retirement Blueprint</h2>
            <p>Age ${profile.currentAge || '—'} → Age ${profile.retirementAge || '—'} · ${yearsLeft} years to build wealth</p>
          </div>
          <div class="ret-hero-right">
            <div class="ret-coverage">
              <svg viewBox="0 0 120 120" class="ret-gauge">
                <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="12"/>
                <circle cx="60" cy="60" r="50" fill="none"
                  stroke="${coveragePct >= 80 ? '#4ade80' : coveragePct >= 50 ? 'var(--gold)' : '#f87171'}"
                  stroke-width="12" stroke-dasharray="314"
                  stroke-dashoffset="${314 - (314 * coveragePct / 100)}"
                  stroke-linecap="round" transform="rotate(-90 60 60)"/>
              </svg>
              <div class="ret-gauge-center">
                <div class="ret-gauge-pct">${Math.round(coveragePct)}%</div>
                <div class="ret-gauge-label">Coverage</div>
              </div>
            </div>
          </div>
        </div>

        <div class="ret-numbers-grid">
          <div class="ret-num-card">
            <div class="rnc-label">Monthly Need Today</div>
            <div class="rnc-val">₹${Math.round(monthlyNeed).toLocaleString('en-IN')}</div>
          </div>
          <div class="ret-num-card accent">
            <div class="rnc-label">Monthly Need @ Retirement</div>
            <div class="rnc-val">₹${Math.round(inflatedNeed).toLocaleString('en-IN')}</div>
          </div>
          <div class="ret-num-card">
            <div class="rnc-label">Corpus Required</div>
            <div class="rnc-val">${CalcEngine.fmt(corpusNeeded)}</div>
          </div>
          <div class="ret-num-card">
            <div class="rnc-label">Current Portfolio</div>
            <div class="rnc-val">${CalcEngine.fmt(currentTotal)}</div>
          </div>
          <div class="ret-num-card ${projectedTotal >= corpusNeeded ? 'green' : 'amber'}">
            <div class="rnc-label">Projected @ Retirement</div>
            <div class="rnc-val">${CalcEngine.fmt(projectedTotal)}</div>
          </div>
          <div class="ret-num-card ${projectedTotal >= corpusNeeded ? 'green' : 'red'}">
            <div class="rnc-label">Surplus / (Gap)</div>
            <div class="rnc-val">${CalcEngine.fmt(projectedTotal - corpusNeeded)}</div>
          </div>
        </div>

        <div class="ret-phases">
          <h3>Income Phases</h3>
          <div class="chart-card"><div class="chart-wrap-md"><canvas id="chart-retirement"></canvas></div></div>
        </div>

        <div class="ret-levers">
          <h3>What If? Levers</h3>
          <div class="levers-grid">
            <div class="lever-card">
              <div class="lever-label">Retire 2 years later (age ${(profile.retirementAge || 55) + 2})</div>
              <div class="lever-impact positive">+${CalcEngine.fmt(currentTotal * Math.pow(1.08, yearsLeft + 2) - projectedTotal)} more corpus</div>
            </div>
            <div class="lever-card">
              <div class="lever-label">Increase SIP by ₹10,000/month</div>
              <div class="lever-impact positive">+${CalcEngine.fmt(CalcEngine.fvSIP(10000, 0.08, yearsLeft, 0.10))} more</div>
            </div>
            <div class="lever-card">
              <div class="lever-label">Reduce monthly need by 20%</div>
              <div class="lever-impact positive">Corpus need drops to ${CalcEngine.fmt(corpusNeeded * 0.8)}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  // ── INSIGHTS ──────────────────────────────────────────────────────
  const renderInsights = () => {
    const insights = generateInsights();
    return `
      <div class="module-insights">
        <div class="insights-intro">
          <div class="insights-icon">💡</div>
          <div>
            <h3>Personalised Insights</h3>
            <p>Based on your current portfolio, goals, and savings rate</p>
          </div>
        </div>
        <div class="insights-list">
          ${insights.map(i => `
            <div class="insight-card priority-${i.priority}">
              <div class="ic-header">
                <div class="ic-icon">${i.icon}</div>
                <div class="ic-title">${i.title}</div>
                <div class="ic-priority ${i.priority}">${i.priority}</div>
              </div>
              <div class="ic-body">${i.body}</div>
              ${i.action ? `<button class="ic-action" onclick="${i.action.fn}">${i.action.label}</button>` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  };

  // ── SETTINGS ──────────────────────────────────────────────────────
  const renderSettings = () => {
    const s = data.settings || {};
    const p = data.profile || {};
    return `
      <div class="module-settings">
        <div class="settings-grid">
          <div class="settings-section">
            <h3>Profile</h3>
            <div class="settings-fields">
              ${settingField('Name', 'profile.name', p.name || '', 'text')}
              ${settingField('Current Age', 'profile.currentAge', p.currentAge || '', 'number')}
              ${settingField('Retirement Age', 'profile.retirementAge', p.retirementAge || '', 'number')}
              ${settingField('Monthly Income (₹)', 'profile.monthlyIncome', p.monthlyIncome || '', 'number')}
            </div>
          </div>
          <div class="settings-section">
            <h3>Inflation Rates</h3>
            <div class="settings-fields">
              ${settingField('General Inflation', 'settings.generalInflation', (s.generalInflation || 0.06) * 100, 'number', '%')}
              ${settingField('Education Inflation', 'settings.educationInflation', (s.educationInflation || 0.07) * 100, 'number', '%')}
              ${settingField('Retirement Inflation', 'settings.retirementInflation', (s.retirementInflation || 0.06) * 100, 'number', '%')}
            </div>
          </div>
          <div class="settings-section">
            <h3>Return Rates</h3>
            <div class="settings-fields">
              ${settingField('EPF Return', 'settings.epfReturn', (s.epfReturn || 0.07) * 100, 'number', '%')}
              ${settingField('NPS Return', 'settings.npsReturn', (s.npsReturn || 0.09) * 100, 'number', '%')}
              ${settingField('MF Equity Return', 'settings.mfEquityReturn', (s.mfEquityReturn || 0.08) * 100, 'number', '%')}
              ${settingField('MF Aggressive Return', 'settings.mfAggressiveReturn', (s.mfAggressiveReturn || 0.12) * 100, 'number', '%')}
              ${settingField('PPF Return', 'settings.ppfReturn', (s.ppfReturn || 0.071) * 100, 'number', '%')}
              ${settingField('Post-Retirement Return', 'settings.postRetirementReturn', (s.postRetirementReturn || 0.07) * 100, 'number', '%')}
            </div>
          </div>
          <div class="settings-section">
            <h3>Withdrawal</h3>
            <div class="settings-fields">
              ${settingField('Safe Withdrawal Rate', 'settings.swr', (s.swr || 0.04) * 100, 'number', '%')}
              ${settingField('SIP Annual Step-Up', 'settings.sipStepUp', (s.sipStepUp || 0.10) * 100, 'number', '%')}
            </div>
          </div>
        </div>
        <div class="settings-actions">
          <button class="btn-primary" onclick="DashboardApp.saveSettings()">Save Changes</button>
          <button class="btn-secondary" onclick="DashboardApp.exportData()">Export Data (JSON)</button>
          <button class="btn-danger" onclick="DashboardApp.resetApp()">Reset All Data</button>
        </div>
      </div>
    `;
  };

  const settingField = (label, key, value, type, unit = '') => `
    <div class="sf-row">
      <label>${label}</label>
      <div class="sf-input-wrap">
        <input type="${type}" class="sf-input" data-key="${key}" value="${value}" step="${type === 'number' ? 0.1 : undefined}">
        ${unit ? `<span class="sf-unit">${unit}</span>` : ''}
      </div>
    </div>
  `;

  // ── CHART INITIALIZATION ──────────────────────────────────────────
  const initCharts = () => {
    destroyCharts();
    if (activeModule === 'overview') {
      initAllocationChart();
      initGrowthChart();
    } else if (activeModule === 'portfolio') {
      initPortfolioDonutChart();
    } else if (activeModule === 'projections') {
      initProjectionsChart();
    } else if (activeModule === 'sips') {
      initSIPGrowthChart();
    } else if (activeModule === 'retirement') {
      initRetirementChart();
    }
  };

  const destroyCharts = () => {
    Object.values(charts).forEach(c => { try { c.destroy(); } catch(e) {} });
    charts = {};
  };

  const CHART_DEFAULTS = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: 'rgba(255,255,255,0.6)', font: { family: 'DM Sans' } } },
      tooltip: {
        backgroundColor: 'rgba(15,20,40,0.95)',
        borderColor: 'rgba(255,255,255,0.1)',
        borderWidth: 1,
        titleColor: '#fff',
        bodyColor: 'rgba(255,255,255,0.7)',
        titleFont: { family: 'DM Sans', size: 13 },
        bodyFont: { family: 'DM Sans', size: 12 },
        padding: 12
      }
    },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(255,255,255,0.5)', font: { family: 'DM Sans' } } },
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(255,255,255,0.5)', font: { family: 'DM Sans' } } }
    }
  };

  const initAllocationChart = () => {
    const canvas = document.getElementById('chart-allocation');
    if (!canvas) return;
    const portfolio = data.portfolio || [];
    const grouped = {};
    portfolio.forEach(a => {
      const type = OnboardingModule.ASSET_TYPES.find(t => t.value === a.type);
      const cat = type?.category || 'Other';
      grouped[cat] = (grouped[cat] || 0) + (a.currentValueL || 0);
    });
    const colors = ['#C9A84C', '#4A90D9', '#4ade80', '#f87171', '#a78bfa', '#fb923c'];
    charts.allocation = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: Object.keys(grouped),
        datasets: [{ data: Object.values(grouped), backgroundColor: colors.slice(0, Object.keys(grouped).length), borderWidth: 0, hoverOffset: 8 }]
      },
      options: { ...CHART_DEFAULTS, cutout: '65%', scales: undefined, plugins: { ...CHART_DEFAULTS.plugins, legend: { position: 'bottom', labels: { ...CHART_DEFAULTS.plugins.legend.labels, padding: 16 } } } }
    });
  };

  const initGrowthChart = () => {
    const canvas = document.getElementById('chart-growth');
    if (!canvas) return;
    const profile = data.profile || {};
    const currentYear = new Date().getFullYear();
    const retYear = currentYear + (profile.retirementAge - profile.currentAge);
    const years = Array.from({length: retYear - currentYear + 1}, (_, i) => currentYear + i);
    const total = (data.portfolio || []).reduce((s, a) => s + (a.currentValueL || 0), 0);
    const sip = (data.sips || []).reduce((s, sip) => s + (sip.monthlyAmount || 0), 0);

    let runningTotal = total;
    const values = years.map((yr, i) => {
      if (i > 0) {
        runningTotal = runningTotal * 1.08 + (sip * 12 / 100000);
      }
      return runningTotal.toFixed(1);
    });

    charts.growth = new Chart(canvas, {
      type: 'line',
      data: {
        labels: years,
        datasets: [{
          label: 'Portfolio (₹L)',
          data: values,
          borderColor: '#C9A84C',
          backgroundColor: 'rgba(201,168,76,0.08)',
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 6,
          borderWidth: 2.5
        }]
      },
      options: { ...CHART_DEFAULTS, plugins: { ...CHART_DEFAULTS.plugins, legend: { display: false } } }
    });
  };

  const initPortfolioDonutChart = () => {
    const canvas = document.getElementById('chart-portfolio-donut');
    if (!canvas) return;
    const portfolio = data.portfolio || [];
    const colors = ['#C9A84C','#4A90D9','#4ade80','#f87171','#a78bfa','#fb923c','#38bdf8','#f472b6','#a3e635','#fbbf24'];
    charts.portfolioDonut = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: portfolio.map(a => OnboardingModule.ASSET_TYPES.find(t => t.value === a.type)?.label || a.type),
        datasets: [{ data: portfolio.map(a => a.currentValueL || 0), backgroundColor: colors.slice(0, portfolio.length), borderWidth: 0, hoverOffset: 8 }]
      },
      options: { ...CHART_DEFAULTS, cutout: '60%', scales: undefined, plugins: { ...CHART_DEFAULTS.plugins, legend: { position: 'bottom', labels: { ...CHART_DEFAULTS.plugins.legend.labels, padding: 12, boxWidth: 12 } } } }
    });
  };

  const initProjectionsChart = () => {
    const canvas = document.getElementById('chart-projections');
    if (!canvas) return;
    const profile = data.profile || {};
    const currentYear = new Date().getFullYear();
    const retYear = currentYear + ((profile.retirementAge || 55) - (profile.currentAge || 44));
    const endYear = retYear + 5;
    const years = Array.from({length: endYear - currentYear + 1}, (_, i) => currentYear + i);
    const total = (data.portfolio || []).reduce((s, a) => s + (a.currentValueL || 0), 0);
    const sip = (data.sips || []).reduce((s, sp) => s + (sp.monthlyAmount || 0), 0);
    const retGoal = (data.goals || []).find(g => g.type === 'RETIREMENT');
    const monthlyNeed = retGoal ? retGoal.todayValueL * 100000 : 300000;

    let runPortfolio = total, runFree = total * 0.6;
    const portfolioVals = [], freeVals = [], targetLine = [];
    years.forEach((yr, i) => {
      if (i > 0) {
        const isRetired = yr > retYear;
        const sipContrib = isRetired ? 0 : sip * 12 / 100000;
        runPortfolio = runPortfolio * (isRetired ? 1.07 : 1.08) + sipContrib;
        runFree = runFree * (isRetired ? 1.07 : 1.08) + sipContrib * 0.6;
      }
      portfolioVals.push(runPortfolio.toFixed(1));
      freeVals.push(runFree.toFixed(1));
      const yearsToRet = retYear - yr;
      const inflNeed = monthlyNeed * Math.pow(1.06, Math.max(0, (profile.retirementAge || 55) - (profile.currentAge || 44) + (yr - currentYear)));
      targetLine.push(CalcEngine.retirementCorpus(inflNeed / 100000, 0.04).toFixed(1));
    });

    const goalMarkers = (data.goals || []).filter(g => g.type !== 'RETIREMENT' && g.targetYear >= currentYear && g.targetYear <= endYear).map(g => ({
      xval: g.targetYear, yval: freeVals[years.indexOf(g.targetYear)] || 0, label: g.name || g.type
    }));

    charts.projections = new Chart(canvas, {
      type: 'line',
      data: {
        labels: years,
        datasets: [
          { label: 'Total Portfolio', data: portfolioVals, borderColor: '#4A90D9', backgroundColor: 'rgba(74,144,217,0.06)', fill: true, tension: 0.4, pointRadius: 0, borderWidth: 2.5 },
          { label: 'Free Retirement Corpus', data: freeVals, borderColor: '#C9A84C', backgroundColor: 'rgba(201,168,76,0.06)', fill: true, tension: 0.4, pointRadius: 0, borderWidth: 2.5 },
          { label: 'Target Corpus', data: targetLine, borderColor: '#f87171', borderDash: [6, 4], fill: false, tension: 0, pointRadius: 0, borderWidth: 1.5 }
        ]
      },
      options: {
        ...CHART_DEFAULTS,
        plugins: {
          ...CHART_DEFAULTS.plugins,
          annotation: { annotations: { retireLine: { type: 'line', xMin: retYear, xMax: retYear, borderColor: 'rgba(255,255,255,0.2)', borderWidth: 1.5, borderDash: [4,4], label: { content: `Retire ${retYear}`, enabled: true, color: 'rgba(255,255,255,0.5)', font: { size: 11 } } } } }
        }
      }
    });
  };

  const initSIPGrowthChart = () => {
    const canvas = document.getElementById('chart-sip-growth');
    if (!canvas) return;
    const profile = data.profile || {};
    const sips = data.sips || [];
    const yearsLeft = (profile.retirementAge || 55) - (profile.currentAge || 44);
    const years = Array.from({length: yearsLeft + 1}, (_, i) => (new Date().getFullYear()) + i);

    const datasets = sips.slice(0, 5).map((sip, idx) => {
      const asset = (data.portfolio || []).find(a => a.id === sip.assetId);
      const rate = CalcEngine.getReturnRate(asset?.type || 'MF_EQUITY', data.settings);
      const colors = ['#C9A84C','#4A90D9','#4ade80','#f87171','#a78bfa'];
      let corpus = 0;
      const values = years.map((yr, i) => {
        if (i > 0) corpus = corpus * (1 + rate) + (sip.monthlyAmount || 0) * Math.pow(1 + (sip.stepUp || 0.10), i - 1) * 12 / 100000;
        return corpus.toFixed(1);
      });
      const type = OnboardingModule.ASSET_TYPES.find(t => t.value === asset?.type);
      return { label: asset?.name || type?.label || 'SIP', data: values, borderColor: colors[idx], backgroundColor: colors[idx] + '15', fill: true, tension: 0.4, pointRadius: 0, borderWidth: 2 };
    });

    charts.sipGrowth = new Chart(canvas, {
      type: 'line',
      data: { labels: years, datasets },
      options: { ...CHART_DEFAULTS }
    });
  };

  const initRetirementChart = () => {
    const canvas = document.getElementById('chart-retirement');
    if (!canvas) return;
    const profile = data.profile || {};
    const retGoal = (data.goals || []).find(g => g.type === 'RETIREMENT');
    const monthlyNeed = retGoal ? retGoal.todayValueL * 100000 : 300000;
    const yearsLeft = (profile.retirementAge || 55) - (profile.currentAge || 44);

    charts.retirement = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: ['Age 55-60\n(Retirement Phase A)', 'Age 60-70\n(Active)', 'Age 70+\n(Late Retirement)'],
        datasets: [
          { label: 'Estimated Monthly Income', data: [
              Math.round(((data.portfolio||[]).reduce((s,a)=>s+(a.currentValueL||0),0)*Math.pow(1.08,yearsLeft)*100000*0.04)/12),
              Math.round(((data.portfolio||[]).reduce((s,a)=>s+(a.currentValueL||0),0)*Math.pow(1.08,yearsLeft+5)*100000*0.04)/12),
              Math.round(((data.portfolio||[]).reduce((s,a)=>s+(a.currentValueL||0),0)*Math.pow(1.08,yearsLeft+15)*100000*0.04)/12),
          ], backgroundColor: '#C9A84C88', borderColor: '#C9A84C', borderWidth: 2, borderRadius: 6 },
          { label: 'Required Monthly Income', data: [
              Math.round(monthlyNeed * Math.pow(1.06, yearsLeft)),
              Math.round(monthlyNeed * Math.pow(1.06, yearsLeft + 5)),
              Math.round(monthlyNeed * Math.pow(1.06, yearsLeft + 15)),
          ], backgroundColor: '#f8717120', borderColor: '#f87171', borderWidth: 2, borderRadius: 6 }
        ]
      },
      options: { ...CHART_DEFAULTS, plugins: { ...CHART_DEFAULTS.plugins } }
    });
  };

  // ── HELPERS & DATA ────────────────────────────────────────────────
  const getScoreClass = (score) => score >= 75 ? 'score-green' : score >= 50 ? 'score-gold' : 'score-red';
  const getScoreColor = (score) => score >= 75 ? '#4ade80' : score >= 50 ? 'var(--gold)' : '#f87171';
  const getScoreGrade = (score) => score >= 80 ? 'Excellent' : score >= 65 ? 'On Track' : score >= 45 ? 'Needs Attention' : 'Action Required';
  const getScoreDesc = (score) => score >= 80 ? 'Your plan is well-structured. Keep going.' : score >= 65 ? 'Good foundation, a few areas to improve.' : score >= 45 ? 'Some goals need more funding.' : 'Let\'s build a stronger financial plan together.';

  const getInsightCount = () => generateInsights().filter(i => i.priority === 'high').length;

  const generateInsights = () => {
    const insights = [];
    const profile = data.profile || {};
    const sips = data.sips || [];
    const goals = data.goals || [];
    const portfolio = data.portfolio || [];
    const totalSIP = sips.reduce((s, sip) => s + (sip.monthlyAmount || 0), 0);
    const income = profile.monthlyIncome || 1;
    const savingsRate = totalSIP / income;

    if (savingsRate < 0.15) insights.push({ priority: 'high', icon: '📈', title: 'Savings rate below 15%', body: `You're saving ${Math.round(savingsRate * 100)}% of your income. Financial planners recommend at least 20-25% for early retirement. Even a ₹5,000/month increase compounded over 10 years makes a significant difference.`, action: { label: 'Adjust SIPs →', fn: "DashboardApp.navigate('sips')" } });

    const hasGold = portfolio.some(a => a.type === 'GOLD');
    const hasDebt = portfolio.some(a => ['EPF','PPF','FD','DEBT'].includes(a.type));
    const hasEquity = portfolio.some(a => ['MF_EQUITY','STOCKS','MF_AGGRESSIVE'].includes(a.type));
    if (!hasGold) insights.push({ priority: 'medium', icon: '🥇', title: 'No inflation hedge (Gold)', body: 'Gold has historically maintained purchasing power over long periods. A 5-10% allocation can protect against currency devaluation and market downturns.', action: { label: 'Add Gold →', fn: "DashboardApp.addAsset()" } });
    if (!hasDebt && !hasEquity) insights.push({ priority: 'high', icon: '⚖️', title: 'Consider diversifying your portfolio', body: 'A balanced portfolio typically includes both fixed income (safety) and equity (growth). Review your allocation in the Portfolio tab.', action: { label: 'View Portfolio →', fn: "DashboardApp.navigate('portfolio')" } });

    const unfundedGoals = goals.filter(g => {
      const a = CalcEngine.analyzeGoal(g, data);
      return a.progressPct < 30;
    });
    if (unfundedGoals.length > 0) insights.push({ priority: 'high', icon: '🎯', title: `${unfundedGoals.length} goal(s) under 30% funded`, body: `${unfundedGoals.map(g => g.name || g.type).join(', ')} ${unfundedGoals.length === 1 ? 'is' : 'are'} significantly underfunded. Consider increasing SIPs or adding dedicated funding sources.`, action: { label: 'Review Goals →', fn: "DashboardApp.navigate('goals')" } });

    if (!goals.find(g => g.type === 'EMERGENCY')) insights.push({ priority: 'medium', icon: '🛡️', title: 'No emergency fund goal', body: "A 6-12 month expense buffer is the foundation of financial security. It prevents you from breaking long-term investments during a crisis.", action: { label: 'Add Emergency Fund →', fn: "DashboardApp.addGoal()" } });

    const yearsLeft = (profile.retirementAge || 55) - (profile.currentAge || 44);
    if (yearsLeft < 10 && savingsRate < 0.30) insights.push({ priority: 'high', icon: '⏰', title: 'Less than 10 years to retirement', body: `With ${yearsLeft} years to retirement, you may need to significantly accelerate savings. The corpus target grows with inflation each year — time is your most critical resource now.`, action: { label: 'See Retirement Plan →', fn: "DashboardApp.navigate('retirement')" } });

    if (insights.length === 0) insights.push({ priority: 'low', icon: '✅', title: "You're on a great track", body: "Your portfolio is diversified, savings rate is healthy, and goals are funded. Keep reviewing annually and adjust for life changes.", action: null });

    return insights;
  };

  const generateActions = () => {
    const actions = [];
    const totalSIP = (data.sips || []).reduce((s, sip) => s + (sip.monthlyAmount || 0), 0);
    const income = (data.profile || {}).monthlyIncome || 1;
    if (totalSIP / income < 0.20) actions.push({ icon: '📈', title: 'Increase your monthly SIP', desc: 'You\'re below the recommended 20% savings rate', priority: 'high' });
    if (!(data.goals || []).find(g => g.type === 'RETIREMENT')) actions.push({ icon: '🌅', title: 'Define your retirement goal', desc: 'Set your target monthly income in retirement', priority: 'high' });
    if ((data.portfolio || []).length < 3) actions.push({ icon: '💼', title: 'Diversify your portfolio', desc: 'Add more asset classes to reduce concentration risk', priority: 'medium' });
    actions.push({ icon: '📅', title: 'Review your plan annually', desc: 'Update values after salary hikes or major life events', priority: 'low' });
    return actions.slice(0, 4);
  };

  const generateMilestones = () => {
    const profile = data.profile || {};
    const currentYear = new Date().getFullYear();
    const ms = [];
    const goals = data.goals || [];
    goals.forEach(g => {
      const type = OnboardingModule.GOAL_TYPES.find(t => t.value === g.type);
      const analysis = CalcEngine.analyzeGoal(g, data);
      ms.push({ year: g.targetYear, age: profile.currentAge + (g.targetYear - currentYear), event: `${type?.icon || '⭐'} ${g.name || type?.label}`, value: CalcEngine.fmt(analysis.targetL) });
    });
    ms.push({ year: currentYear + (profile.retirementAge - profile.currentAge), age: profile.retirementAge, event: '🌅 Retirement', value: 'Financial Independence' });
    return ms.sort((a, b) => a.year - b.year);
  };

  const getAdjustedProjection = (returnAdj) => {
    const total = (data.portfolio || []).reduce((s, a) => s + (a.currentValueL || 0), 0);
    const sip = (data.sips || []).reduce((s, sp) => s + (sp.monthlyAmount || 0), 0);
    const profile = data.profile || {};
    const yearsLeft = (profile.retirementAge || 55) - (profile.currentAge || 44);
    const rate = 0.08 + returnAdj;
    let corpus = total;
    for (let i = 0; i < yearsLeft; i++) corpus = corpus * (1 + rate) + sip * 12 / 100000;
    return corpus * 0.6;
  };

  // ── PUBLIC ACTIONS ────────────────────────────────────────────────
  const navigate = (moduleId) => {
    activeModule = moduleId;
    StorageModule.update('lastActiveModule', moduleId);
    const content = document.getElementById('app-content');
    if (content) {
      content.style.opacity = '0';
      content.style.transform = 'translateY(8px)';
      setTimeout(() => {
        content.innerHTML = renderModule(moduleId);
        content.style.transition = 'all 0.25s ease';
        content.style.opacity = '1';
        content.style.transform = 'translateY(0)';
        setTimeout(() => initCharts(), 50);
      }, 150);
    }
    // Update nav active state
    document.querySelectorAll('.app-nav-item').forEach(el => {
      el.classList.toggle('active', el.getAttribute('onclick')?.includes(`'${moduleId}'`));
    });
    document.querySelector('.app-page-title').textContent = MODULES.find(m => m.id === moduleId)?.label || moduleId;
  };

  const addGoal = () => {
    showModal('Add Goal', `
      <div class="modal-form">
        <div class="mf-row">
          <label>Goal Type</label>
          <select id="modal-goal-type" class="ob-select">
            ${OnboardingModule.GOAL_TYPES.map(t => `<option value="${t.value}">${t.icon} ${t.label}</option>`).join('')}
          </select>
        </div>
        <div class="mf-row">
          <label>Goal Name</label>
          <input type="text" id="modal-goal-name" class="ob-input" placeholder="e.g. Sara's MBA">
        </div>
        <div class="mf-row">
          <label>Today's Value (₹L)</label>
          <input type="number" id="modal-goal-value" class="ob-input" placeholder="e.g. 60" step="0.1">
        </div>
        <div class="mf-row">
          <label>Target Year</label>
          <input type="number" id="modal-goal-year" class="ob-input" value="${new Date().getFullYear() + 10}" min="${new Date().getFullYear() + 1}" max="${new Date().getFullYear() + 40}">
        </div>
      </div>
    `, () => {
      const type = document.getElementById('modal-goal-type')?.value;
      const name = document.getElementById('modal-goal-name')?.value;
      const value = parseFloat(document.getElementById('modal-goal-value')?.value) || 0;
      const year = parseInt(document.getElementById('modal-goal-year')?.value);
      if (!name || !year) { showToast('Please fill all fields', 'error'); return; }
      const newGoal = { id: 'goal_' + Date.now(), type, name, todayValueL: value, targetYear: year, fundingSourceIds: [] };
      data.goals = [...(data.goals || []), newGoal];
      StorageModule.save(data);
      closeModal();
      navigate('goals');
      showToast('Goal added ✓');
    });
  };

  const editGoal = (id) => {
    const goal = (data.goals || []).find(g => g.id === id);
    if (!goal) return;
    showModal('Edit Goal', `
      <div class="modal-form">
        <div class="mf-row">
          <label>Goal Name</label>
          <input type="text" id="modal-goal-name" class="ob-input" value="${goal.name || ''}">
        </div>
        <div class="mf-row">
          <label>Today's Value (₹L)</label>
          <input type="number" id="modal-goal-value" class="ob-input" value="${goal.todayValueL || 0}" step="0.1">
        </div>
        <div class="mf-row">
          <label>Target Year</label>
          <input type="number" id="modal-goal-year" class="ob-input" value="${goal.targetYear}">
        </div>
      </div>
    `, () => {
      goal.name = document.getElementById('modal-goal-name')?.value || goal.name;
      goal.todayValueL = parseFloat(document.getElementById('modal-goal-value')?.value) || goal.todayValueL;
      goal.targetYear = parseInt(document.getElementById('modal-goal-year')?.value) || goal.targetYear;
      StorageModule.save(data);
      closeModal();
      navigate('goals');
      showToast('Goal updated ✓');
    });
  };

  const deleteGoal = (id) => {
    if (!confirm('Delete this goal?')) return;
    data.goals = (data.goals || []).filter(g => g.id !== id);
    StorageModule.save(data);
    navigate('goals');
    showToast('Goal deleted');
  };

  const addAsset = () => {
    showModal('Add Asset', `
      <div class="modal-form">
        <div class="mf-row">
          <label>Asset Type</label>
          <select id="modal-asset-type" class="ob-select">
            ${OnboardingModule.ASSET_TYPES.map(t => `<option value="${t.value}">${t.icon} ${t.label}</option>`).join('')}
          </select>
        </div>
        <div class="mf-row">
          <label>Name / Label</label>
          <input type="text" id="modal-asset-name" class="ob-input" placeholder="e.g. My EPF">
        </div>
        <div class="mf-row">
          <label>Current Value (₹L)</label>
          <input type="number" id="modal-asset-value" class="ob-input" placeholder="e.g. 52.1" step="0.1">
        </div>
      </div>
    `, () => {
      const type = document.getElementById('modal-asset-type')?.value;
      const name = document.getElementById('modal-asset-name')?.value;
      const value = parseFloat(document.getElementById('modal-asset-value')?.value) || 0;
      const newAsset = { id: 'asset_' + Date.now(), type, name, currentValueL: value };
      data.portfolio = [...(data.portfolio || []), newAsset];
      StorageModule.save(data);
      closeModal();
      navigate('portfolio');
      showToast('Asset added ✓');
    });
  };

  const editAsset = (id) => {
    const asset = (data.portfolio || []).find(a => a.id === id);
    if (!asset) return;
    showModal('Edit Asset', `
      <div class="modal-form">
        <div class="mf-row">
          <label>Name</label>
          <input type="text" id="modal-asset-name" class="ob-input" value="${asset.name || ''}">
        </div>
        <div class="mf-row">
          <label>Current Value (₹L)</label>
          <input type="number" id="modal-asset-value" class="ob-input" value="${asset.currentValueL || 0}" step="0.1">
        </div>
      </div>
    `, () => {
      asset.name = document.getElementById('modal-asset-name')?.value || asset.name;
      asset.currentValueL = parseFloat(document.getElementById('modal-asset-value')?.value) || asset.currentValueL;
      StorageModule.save(data);
      closeModal();
      navigate('portfolio');
      showToast('Asset updated ✓');
    });
  };

  const deleteAsset = (id) => {
    if (!confirm('Remove this asset?')) return;
    data.portfolio = (data.portfolio || []).filter(a => a.id !== id);
    data.sips = (data.sips || []).filter(s => s.assetId !== id);
    StorageModule.save(data);
    navigate('portfolio');
    showToast('Asset removed');
  };

  const addSIP = () => {
    const portfolio = data.portfolio || [];
    if (portfolio.length === 0) { showToast('Add assets in Portfolio first', 'error'); navigate('portfolio'); return; }
    showModal('Add SIP', `
      <div class="modal-form">
        <div class="mf-row">
          <label>Asset</label>
          <select id="modal-sip-asset" class="ob-select">
            ${portfolio.map(a => { const t = OnboardingModule.ASSET_TYPES.find(at => at.value === a.type); return `<option value="${a.id}">${t?.icon} ${a.name || t?.label}</option>`; }).join('')}
          </select>
        </div>
        <div class="mf-row">
          <label>Monthly Amount (₹)</label>
          <input type="number" id="modal-sip-amount" class="ob-input" placeholder="e.g. 50000">
        </div>
        <div class="mf-row">
          <label>Annual Step-Up %</label>
          <input type="number" id="modal-sip-stepup" class="ob-input" value="10" min="0" max="30">
        </div>
      </div>
    `, () => {
      const assetId = document.getElementById('modal-sip-asset')?.value;
      const amount = parseFloat(document.getElementById('modal-sip-amount')?.value) || 0;
      const stepUp = parseFloat(document.getElementById('modal-sip-stepup')?.value || '10') / 100;
      if (!amount) { showToast('Enter a monthly amount', 'error'); return; }
      data.sips = [...(data.sips || []), { id: 'sip_' + Date.now(), assetId, monthlyAmount: amount, stepUp }];
      StorageModule.save(data);
      closeModal();
      navigate('sips');
      showToast('SIP added ✓');
    });
  };

  const editSIP = (id) => {
    const sip = (data.sips || []).find(s => s.id === id);
    if (!sip) return;
    showModal('Edit SIP', `
      <div class="modal-form">
        <div class="mf-row">
          <label>Monthly Amount (₹)</label>
          <input type="number" id="modal-sip-amount" class="ob-input" value="${sip.monthlyAmount || 0}">
        </div>
        <div class="mf-row">
          <label>Annual Step-Up %</label>
          <input type="number" id="modal-sip-stepup" class="ob-input" value="${(sip.stepUp || 0.10) * 100}">
        </div>
      </div>
    `, () => {
      sip.monthlyAmount = parseFloat(document.getElementById('modal-sip-amount')?.value) || sip.monthlyAmount;
      sip.stepUp = parseFloat(document.getElementById('modal-sip-stepup')?.value || '10') / 100;
      StorageModule.save(data);
      closeModal();
      navigate('sips');
      showToast('SIP updated ✓');
    });
  };

  const deleteSIP = (id) => {
    if (!confirm('Remove this SIP?')) return;
    data.sips = (data.sips || []).filter(s => s.id !== id);
    StorageModule.save(data);
    navigate('sips');
    showToast('SIP removed');
  };

  const refreshProjectionChart = () => { destroyCharts(); setTimeout(() => initProjectionsChart(), 50); };

  const saveSettings = () => {
    document.querySelectorAll('.sf-input').forEach(input => {
      const key = input.getAttribute('data-key');
      if (!key) return;
      let value = input.type === 'number' ? parseFloat(input.value) : input.value;
      if (key.startsWith('settings.') && key !== 'settings.currency') value = value / 100;
      StorageModule.update(key, value);
    });
    data = StorageModule.load();
    showToast('Settings saved ✓');
    render(document.querySelector('.app-shell')?.parentElement || document.body.firstChild);
  };

  const exportData = () => {
    const blob = new Blob([StorageModule.exportData()], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'wealthpath-backup.json'; a.click();
    showToast('Data exported ✓');
  };

  const resetApp = () => {
    if (!confirm('This will clear all your data. Are you sure?')) return;
    StorageModule.reset();
    window.location.reload();
  };

  // ── MODAL & TOAST ─────────────────────────────────────────────────
  const showModal = (title, content, onConfirm) => {
    const existing = document.getElementById('wp-modal');
    if (existing) existing.remove();
    const modal = document.createElement('div');
    modal.id = 'wp-modal';
    modal.className = 'wp-modal-overlay';
    modal.innerHTML = `
      <div class="wp-modal">
        <div class="wp-modal-header">
          <h3>${title}</h3>
          <button onclick="document.getElementById('wp-modal').remove()">×</button>
        </div>
        <div class="wp-modal-body">${content}</div>
        <div class="wp-modal-footer">
          <button class="btn-secondary" onclick="document.getElementById('wp-modal').remove()">Cancel</button>
          <button class="btn-primary" id="modal-confirm-btn">Save</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('modal-confirm-btn').onclick = onConfirm;
    modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  };

  const closeModal = () => { document.getElementById('wp-modal')?.remove(); };

  const showToast = (msg, type = 'success') => {
    const toast = document.createElement('div');
    toast.className = `wp-toast ${type}`;
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 2500);
  };

  return { init, navigate, addGoal, editGoal, deleteGoal, addAsset, editAsset, deleteAsset, addSIP, editSIP, deleteSIP, saveSettings, exportData, resetApp, refreshProjectionChart };
})();
