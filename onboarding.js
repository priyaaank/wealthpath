// OnboardingModule — 5-step wizard
const OnboardingModule = (() => {
  let state = {};
  let currentStep = 0;
  let onComplete = null;

  const ASSET_TYPES = [
    { value: 'EPF', label: 'EPF / Provident Fund', icon: '🏛️', category: 'Fixed' },
    { value: 'NPS', label: 'NPS', icon: '🏦', category: 'Fixed' },
    { value: 'PPF', label: 'PPF', icon: '📋', category: 'Fixed' },
    { value: 'SSY', label: 'Sukanya Samriddhi', icon: '👧', category: 'Fixed' },
    { value: 'MF_EQUITY', label: 'Mutual Funds (Equity)', icon: '📈', category: 'Market' },
    { value: 'MF_AGGRESSIVE', label: 'Mutual Funds (Aggressive)', icon: '🚀', category: 'Market' },
    { value: 'STOCKS', label: 'Direct Stocks', icon: '📊', category: 'Market' },
    { value: 'GOLD', label: 'Gold (Physical/SGB)', icon: '🥇', category: 'Alternative' },
    { value: 'REAL_ESTATE', label: 'Real Estate', icon: '🏠', category: 'Alternative' },
    { value: 'FD', label: 'Fixed Deposits', icon: '🏪', category: 'Fixed' },
    { value: 'DEBT', label: 'Debt Funds', icon: '📜', category: 'Fixed' },
    { value: 'CRYPTO', label: 'Crypto', icon: '₿', category: 'Alternative' },
    { value: 'OTHER', label: 'Other', icon: '📁', category: 'Other' },
  ];

  const GOAL_TYPES = [
    { value: 'RETIREMENT', label: 'Retirement', icon: '🌅', description: 'Monthly income after you stop working' },
    { value: 'EDUCATION', label: "Child's Education", icon: '🎓', description: 'College, abroad, professional degrees' },
    { value: 'MARRIAGE', label: "Child's Marriage", icon: '💍', description: 'Wedding and related expenses' },
    { value: 'HOME', label: 'Buy a Home', icon: '🏡', description: 'Down payment or full purchase' },
    { value: 'EMERGENCY', label: 'Emergency Fund', icon: '🛡️', description: 'Liquid safety net' },
    { value: 'TRAVEL', label: 'Travel / Sabbatical', icon: '✈️', description: 'Dream trips or a career break' },
    { value: 'BUSINESS', label: 'Start a Business', icon: '🚀', description: 'Entrepreneurship corpus' },
    { value: 'OTHER', label: 'Other Goal', icon: '⭐', description: 'Custom financial goal' },
  ];

  const steps = [
    { id: 'welcome', title: 'Let\'s get acquainted', subtitle: 'A few basics to personalise your plan' },
    { id: 'goals', title: 'What are you saving for?', subtitle: 'Select all that apply — we\'ll build a plan for each' },
    { id: 'portfolio', title: 'What do you currently own?', subtitle: 'Your existing assets — approximate values are fine' },
    { id: 'sips', title: 'Your monthly investments', subtitle: 'Current SIPs and recurring investments' },
    { id: 'review', title: 'Looking great', subtitle: 'Here\'s what we\'ve built together' },
  ];

  const init = (container, data, onCompleteCallback) => {
    state = {
      profile: data.profile || {},
      goals: data.goals || [],
      portfolio: data.portfolio || [],
      sips: data.sips || [],
      settings: data.settings || {}
    };
    onComplete = onCompleteCallback;
    currentStep = 0;
    render(container);
  };

  const render = (container) => {
    container.innerHTML = `
      <div class="onboarding-shell">
        <div class="onboarding-sidebar">
          <div class="ob-logo">
            <div class="ob-logo-mark">W</div>
            <span>WealthPath</span>
          </div>
          <div class="ob-steps">
            ${steps.map((s, i) => `
              <div class="ob-step ${i === currentStep ? 'active' : ''} ${i < currentStep ? 'done' : ''}" data-step="${i}">
                <div class="ob-step-dot">
                  ${i < currentStep ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20,6 9,17 4,12"/></svg>' : `<span>${i + 1}</span>`}
                </div>
                <div class="ob-step-info">
                  <div class="ob-step-label">${s.title}</div>
                </div>
              </div>
            `).join('')}
          </div>
          <div class="ob-sidebar-quote">
            "The best time to start investing was yesterday. The second best is now."
          </div>
        </div>
        <div class="onboarding-content">
          <div class="ob-content-inner" id="ob-content-inner">
            ${renderStep(currentStep)}
          </div>
          <div class="ob-nav">
            ${currentStep > 0 ? `<button class="ob-btn-back" onclick="OnboardingModule.prevStep()">← Back</button>` : '<div></div>'}
            <div class="ob-progress-dots">
              ${steps.map((_, i) => `<div class="ob-dot ${i === currentStep ? 'active' : ''} ${i < currentStep ? 'done' : ''}"></div>`).join('')}
            </div>
            <button class="ob-btn-next" onclick="OnboardingModule.nextStep()">
              ${currentStep === steps.length - 1 ? 'Launch Dashboard →' : 'Continue →'}
            </button>
          </div>
        </div>
      </div>
    `;
    attachStepListeners();
  };

  const renderStep = (step) => {
    switch (step) {
      case 0: return renderWelcome();
      case 1: return renderGoals();
      case 2: return renderPortfolio();
      case 3: return renderSIPs();
      case 4: return renderReview();
    }
  };

  const renderWelcome = () => `
    <div class="ob-step-content animate-in">
      <div class="ob-step-header">
        <h1>${steps[0].title}</h1>
        <p>${steps[0].subtitle}</p>
      </div>
      <div class="ob-form">
        <div class="ob-form-row two-col">
          <div class="ob-field">
            <label>Your name</label>
            <input type="text" id="ob-name" placeholder="First name" value="${state.profile.name || ''}" class="ob-input">
          </div>
          <div class="ob-field">
            <label>Current age</label>
            <input type="number" id="ob-age" placeholder="e.g. 34" value="${state.profile.currentAge || ''}" min="18" max="70" class="ob-input">
          </div>
        </div>
        <div class="ob-form-row two-col">
          <div class="ob-field">
            <label>Retirement age goal</label>
            <input type="number" id="ob-ret-age" placeholder="e.g. 55" value="${state.profile.retirementAge || ''}" min="40" max="75" class="ob-input">
          </div>
          <div class="ob-field">
            <label>Monthly take-home income</label>
            <div class="ob-input-prefix">
              <span>₹</span>
              <input type="number" id="ob-income" placeholder="e.g. 600000" value="${state.profile.monthlyIncome || ''}" class="ob-input">
            </div>
          </div>
        </div>
        <div class="ob-form-row two-col">
          <div class="ob-field">
            <label>Country / Currency</label>
            <select id="ob-currency" class="ob-select">
              <option value="INR" ${state.settings?.currency === 'INR' ? 'selected' : ''}>🇮🇳 India (₹ Lakhs/Crores)</option>
              <option value="USD" ${state.settings?.currency === 'USD' ? 'selected' : ''}>🇺🇸 USA ($ Millions)</option>
              <option value="GBP" ${state.settings?.currency === 'GBP' ? 'selected' : ''}>🇬🇧 UK (£)</option>
              <option value="AED" ${state.settings?.currency === 'AED' ? 'selected' : ''}>🇦🇪 UAE (د.إ)</option>
            </select>
          </div>
          <div class="ob-field">
            <label>Dependents</label>
            <input type="number" id="ob-dependents" placeholder="e.g. 2" value="${state.profile.dependents || 0}" min="0" max="10" class="ob-input">
          </div>
        </div>
      </div>
    </div>
  `;

  const renderGoals = () => `
    <div class="ob-step-content animate-in">
      <div class="ob-step-header">
        <h1>${steps[1].title}</h1>
        <p>${steps[1].subtitle}</p>
      </div>
      <div class="ob-goals-grid">
        ${GOAL_TYPES.map(g => {
          const existing = state.goals.find(eg => eg.type === g.value);
          return `
          <div class="ob-goal-card ${existing ? 'selected' : ''}" data-goal-type="${g.value}" onclick="OnboardingModule.toggleGoal('${g.value}')">
            <div class="ob-goal-icon">${g.icon}</div>
            <div class="ob-goal-label">${g.label}</div>
            <div class="ob-goal-desc">${g.description}</div>
            <div class="ob-goal-check">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20,6 9,17 4,12"/></svg>
            </div>
          </div>
        `}).join('')}
      </div>
      ${state.goals.length > 0 ? `
        <div class="ob-goals-detail">
          <h3>Quick details for selected goals</h3>
          <div class="ob-goals-detail-list">
            ${state.goals.map(g => renderGoalDetail(g)).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  const renderGoalDetail = (goal) => {
    const type = GOAL_TYPES.find(t => t.value === goal.type);
    const currentYear = new Date().getFullYear();
    return `
      <div class="ob-goal-detail-row" data-goal-id="${goal.id}">
        <div class="ob-goal-detail-header">${type?.icon} ${goal.name || type?.label}</div>
        <div class="ob-goal-detail-fields">
          <div class="ob-field small">
            <label>Goal name</label>
            <input type="text" class="ob-input" placeholder="${type?.label}"
              value="${goal.name || ''}" onchange="OnboardingModule.updateGoalField('${goal.id}','name',this.value)">
          </div>
          <div class="ob-field small">
            <label>Today's value (₹L)</label>
            <input type="number" class="ob-input" placeholder="e.g. 60"
              value="${goal.todayValueL || ''}" onchange="OnboardingModule.updateGoalField('${goal.id}','todayValueL',parseFloat(this.value))">
          </div>
          <div class="ob-field small">
            <label>Target year</label>
            <input type="number" class="ob-input" placeholder="${currentYear + 10}"
              value="${goal.targetYear || ''}" min="${currentYear + 1}" max="${currentYear + 40}"
              onchange="OnboardingModule.updateGoalField('${goal.id}','targetYear',parseInt(this.value))">
          </div>
        </div>
      </div>
    `;
  };

  const renderPortfolio = () => `
    <div class="ob-step-content animate-in">
      <div class="ob-step-header">
        <h1>${steps[2].title}</h1>
        <p>${steps[2].subtitle}</p>
      </div>
      <div class="ob-portfolio-section">
        <div class="ob-asset-type-pills">
          ${['Fixed', 'Market', 'Alternative', 'Other'].map(cat => `
            <div class="ob-cat-group">
              <div class="ob-cat-label">${cat}</div>
              <div class="ob-cat-assets">
                ${ASSET_TYPES.filter(a => a.category === cat).map(a => {
                  const existing = state.portfolio.find(p => p.type === a.value);
                  return `
                  <div class="ob-asset-pill ${existing ? 'active' : ''}" data-type="${a.value}"
                    onclick="OnboardingModule.toggleAsset('${a.value}')">
                    ${a.icon} ${a.label}
                  </div>
                `}).join('')}
              </div>
            </div>
          `).join('')}
        </div>
        ${state.portfolio.length > 0 ? `
          <div class="ob-asset-entries">
            <h3>Enter current values</h3>
            ${state.portfolio.map(asset => {
              const type = ASSET_TYPES.find(a => a.value === asset.type);
              return `
              <div class="ob-asset-entry">
                <div class="ob-ae-label">${type?.icon} ${type?.label}</div>
                <div class="ob-ae-fields">
                  <div class="ob-field small">
                    <label>Current value (₹L)</label>
                    <input type="number" class="ob-input" placeholder="e.g. 52.1"
                      value="${asset.currentValueL || ''}" step="0.1"
                      onchange="OnboardingModule.updateAssetField('${asset.id}','currentValueL',parseFloat(this.value))">
                  </div>
                  <div class="ob-field small">
                    <label>Label (optional)</label>
                    <input type="text" class="ob-input" placeholder="e.g. My EPF"
                      value="${asset.name || ''}"
                      onchange="OnboardingModule.updateAssetField('${asset.id}','name',this.value)">
                  </div>
                </div>
                <button class="ob-ae-remove" onclick="OnboardingModule.removeAsset('${asset.id}')">×</button>
              </div>
            `}).join('')}
          </div>
        ` : `
          <div class="ob-empty-hint">Click asset types above to add your holdings</div>
        `}
      </div>
    </div>
  `;

  const renderSIPs = () => `
    <div class="ob-step-content animate-in">
      <div class="ob-step-header">
        <h1>${steps[3].title}</h1>
        <p>${steps[3].subtitle}</p>
      </div>
      <div class="ob-sips-section">
        <button class="ob-add-sip-btn" onclick="OnboardingModule.addSIP()">+ Add SIP / Investment</button>
        ${state.sips.length === 0 ? `
          <div class="ob-empty-hint">No recurring investments added yet — that's okay, you can add them later</div>
        ` : `
          <div class="ob-sip-list">
            ${state.sips.map(sip => {
              const asset = state.portfolio.find(a => a.id === sip.assetId);
              const type = ASSET_TYPES.find(a => a.value === asset?.type);
              return `
              <div class="ob-sip-entry">
                <div class="ob-sip-select">
                  <select class="ob-select" onchange="OnboardingModule.updateSIPField('${sip.id}','assetId',this.value)">
                    <option value="">Select asset</option>
                    ${state.portfolio.map(a => {
                      const t = ASSET_TYPES.find(at => at.value === a.type);
                      return `<option value="${a.id}" ${a.id === sip.assetId ? 'selected' : ''}>${t?.icon} ${a.name || t?.label}</option>`;
                    }).join('')}
                  </select>
                </div>
                <div class="ob-field small">
                  <label>Monthly (₹)</label>
                  <input type="number" class="ob-input" placeholder="e.g. 50000"
                    value="${sip.monthlyAmount || ''}"
                    onchange="OnboardingModule.updateSIPField('${sip.id}','monthlyAmount',parseFloat(this.value))">
                </div>
                <div class="ob-field small">
                  <label>Step-up % /yr</label>
                  <input type="number" class="ob-input" placeholder="10" value="${(sip.stepUp || 0.10) * 100}"
                    min="0" max="30"
                    onchange="OnboardingModule.updateSIPField('${sip.id}','stepUp',parseFloat(this.value)/100)">
                </div>
                <button class="ob-ae-remove" onclick="OnboardingModule.removeSIP('${sip.id}')">×</button>
              </div>
            `}).join('')}
          </div>
        `}
        <div class="ob-sip-summary">
          <div class="ob-sip-total">
            Total monthly SIPs: <strong>₹${(state.sips.reduce((s, sip) => s + (sip.monthlyAmount || 0), 0)).toLocaleString('en-IN')}</strong>
          </div>
          ${state.profile.monthlyIncome ? `
            <div class="ob-sip-rate">
              ${Math.round((state.sips.reduce((s, sip) => s + (sip.monthlyAmount || 0), 0) / state.profile.monthlyIncome) * 100)}% of take-home income
            </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;

  const renderReview = () => {
    const score = CalcEngine.healthScore(state);
    const totalPortfolio = state.portfolio.reduce((s, a) => s + (a.currentValueL || 0), 0);
    const totalSIP = state.sips.reduce((s, sip) => s + (sip.monthlyAmount || 0), 0);
    return `
      <div class="ob-step-content animate-in">
        <div class="ob-step-header">
          <h1>${steps[4].title}${state.profile.name ? `, ${state.profile.name}` : ''}</h1>
          <p>${steps[4].subtitle}</p>
        </div>
        <div class="ob-review-grid">
          <div class="ob-review-score">
            <div class="ob-score-ring">
              <svg viewBox="0 0 120 120" class="ob-ring-svg">
                <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="8"/>
                <circle cx="60" cy="60" r="50" fill="none" stroke="var(--gold)" stroke-width="8"
                  stroke-dasharray="${314}" stroke-dashoffset="${314 - (314 * score / 100)}"
                  stroke-linecap="round" transform="rotate(-90 60 60)" class="score-arc"/>
              </svg>
              <div class="ob-score-text">
                <div class="ob-score-num">${score}</div>
                <div class="ob-score-label">Health Score</div>
              </div>
            </div>
          </div>
          <div class="ob-review-stats">
            <div class="ob-rstat">
              <div class="ob-rstat-label">Current Portfolio</div>
              <div class="ob-rstat-value">${CalcEngine.fmt(totalPortfolio)}</div>
            </div>
            <div class="ob-rstat">
              <div class="ob-rstat-label">Monthly SIPs</div>
              <div class="ob-rstat-value">${CalcEngine.fmtMonthly(totalSIP)}</div>
            </div>
            <div class="ob-rstat">
              <div class="ob-rstat-label">Goals Defined</div>
              <div class="ob-rstat-value">${state.goals.length}</div>
            </div>
            <div class="ob-rstat">
              <div class="ob-rstat-label">Years to Retire</div>
              <div class="ob-rstat-value">${(state.profile.retirementAge || 60) - (state.profile.currentAge || 30)}</div>
            </div>
          </div>
        </div>
        <div class="ob-review-goals">
          ${state.goals.map(g => {
            const type = GOAL_TYPES.find(t => t.value === g.type);
            const analysis = CalcEngine.analyzeGoal(g, state);
            return `
              <div class="ob-review-goal">
                <span class="ob-rg-icon">${type?.icon}</span>
                <span class="ob-rg-name">${g.name || type?.label}</span>
                <div class="ob-rg-bar-wrap">
                  <div class="ob-rg-bar" style="width: ${analysis.progressPct}%"></div>
                </div>
                <span class="ob-rg-pct">${Math.round(analysis.progressPct)}%</span>
                <span class="ob-rg-target">${CalcEngine.fmt(analysis.targetL)}</span>
              </div>
            `;
          }).join('')}
        </div>
        <div class="ob-review-notice">
          You can refine everything in the dashboard. Rates, amounts, goals — all adjustable anytime.
        </div>
      </div>
    `;
  };

  const attachStepListeners = () => {
    // Step-specific listeners attached via inline handlers above
  };

  // Public API
  const nextStep = () => {
    if (!collectStepData()) return;
    if (currentStep < steps.length - 1) {
      currentStep++;
      const container = document.getElementById('ob-content-inner');
      if (container) {
        container.style.opacity = '0';
        container.style.transform = 'translateX(20px)';
        setTimeout(() => {
          container.innerHTML = renderStep(currentStep);
          container.style.transition = 'all 0.3s ease';
          container.style.opacity = '1';
          container.style.transform = 'translateX(0)';
          updateSidebarAndNav();
          attachStepListeners();
        }, 150);
      }
    } else {
      if (onComplete) onComplete(state);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      collectStepData();
      currentStep--;
      const container = document.getElementById('ob-content-inner');
      if (container) {
        container.style.opacity = '0';
        container.style.transform = 'translateX(-20px)';
        setTimeout(() => {
          container.innerHTML = renderStep(currentStep);
          container.style.transition = 'all 0.3s ease';
          container.style.opacity = '1';
          container.style.transform = 'translateX(0)';
          updateSidebarAndNav();
        }, 150);
      }
    }
  };

  const updateSidebarAndNav = () => {
    // Re-render progress dots and back button
    const nav = document.querySelector('.ob-nav');
    if (nav) {
      nav.innerHTML = `
        ${currentStep > 0 ? `<button class="ob-btn-back" onclick="OnboardingModule.prevStep()">← Back</button>` : '<div></div>'}
        <div class="ob-progress-dots">
          ${steps.map((_, i) => `<div class="ob-dot ${i === currentStep ? 'active' : ''} ${i < currentStep ? 'done' : ''}"></div>`).join('')}
        </div>
        <button class="ob-btn-next" onclick="OnboardingModule.nextStep()">
          ${currentStep === steps.length - 1 ? 'Launch Dashboard →' : 'Continue →'}
        </button>
      `;
    }
    document.querySelectorAll('.ob-step').forEach((el, i) => {
      el.className = `ob-step ${i === currentStep ? 'active' : ''} ${i < currentStep ? 'done' : ''}`;
    });
  };

  const collectStepData = () => {
    switch (currentStep) {
      case 0: {
        const name = document.getElementById('ob-name')?.value;
        const age = parseInt(document.getElementById('ob-age')?.value);
        const retAge = parseInt(document.getElementById('ob-ret-age')?.value);
        const income = parseFloat(document.getElementById('ob-income')?.value);
        const currency = document.getElementById('ob-currency')?.value;
        const dependents = parseInt(document.getElementById('ob-dependents')?.value || '0');
        if (!name || !age || !retAge || !income) {
          showError('Please fill in all required fields');
          return false;
        }
        if (retAge <= age) {
          showError('Retirement age must be greater than current age');
          return false;
        }
        state.profile = { ...state.profile, name, currentAge: age, retirementAge: retAge, monthlyIncome: income, dependents, currentYear: new Date().getFullYear() };
        const currencies = { INR: { symbol: '₹', unit: 'L', divisor: 100000 }, USD: { symbol: '$', unit: 'M', divisor: 1000000 }, GBP: { symbol: '£', unit: 'M', divisor: 1000000 }, AED: { symbol: 'د.إ', unit: 'M', divisor: 1000000 } };
        const curr = currencies[currency] || currencies.INR;
        state.settings = { ...state.settings, currency, ...curr };
        return true;
      }
      case 1: case 2: case 3: return true;
      case 4: return true;
    }
    return true;
  };

  const showError = (msg) => {
    let err = document.querySelector('.ob-error');
    if (!err) {
      err = document.createElement('div');
      err.className = 'ob-error';
      document.querySelector('.ob-content-inner')?.prepend(err);
    }
    err.textContent = msg;
    setTimeout(() => err.remove(), 3000);
  };

  const toggleGoal = (type) => {
    const goalTypes = { RETIREMENT: 'My Retirement', EDUCATION: "Child's Education", MARRIAGE: "Child's Marriage", HOME: 'Buy a Home', EMERGENCY: 'Emergency Fund', TRAVEL: 'Travel Fund', BUSINESS: 'Business Fund', OTHER: 'Custom Goal' };
    const existing = state.goals.findIndex(g => g.type === type);
    if (existing >= 0) {
      state.goals.splice(existing, 1);
    } else {
      state.goals.push({ id: 'goal_' + Date.now() + '_' + Math.random().toString(36).substr(2,5), type, name: goalTypes[type], todayValueL: 0, targetYear: new Date().getFullYear() + 10, fundingSourceIds: [] });
    }
    document.querySelector('.ob-content-inner').innerHTML = renderStep(1);
  };

  const updateGoalField = (id, field, value) => {
    const goal = state.goals.find(g => g.id === id);
    if (goal) goal[field] = value;
  };

  const toggleAsset = (type) => {
    const existing = state.portfolio.findIndex(a => a.type === type);
    if (existing >= 0) {
      state.portfolio.splice(existing, 1);
    } else {
      state.portfolio.push({ id: 'asset_' + Date.now() + '_' + Math.random().toString(36).substr(2,5), type, currentValueL: 0, name: '' });
    }
    document.querySelector('.ob-content-inner').innerHTML = renderStep(2);
  };

  const updateAssetField = (id, field, value) => {
    const asset = state.portfolio.find(a => a.id === id);
    if (asset) asset[field] = value;
  };

  const removeAsset = (id) => {
    state.portfolio = state.portfolio.filter(a => a.id !== id);
    document.querySelector('.ob-content-inner').innerHTML = renderStep(2);
  };

  const addSIP = () => {
    if (state.portfolio.length === 0) {
      showError('Add assets in the previous step first');
      return;
    }
    state.sips.push({ id: 'sip_' + Date.now(), assetId: state.portfolio[0]?.id || '', monthlyAmount: 0, stepUp: 0.10, startYear: new Date().getFullYear() });
    document.querySelector('.ob-content-inner').innerHTML = renderStep(3);
  };

  const updateSIPField = (id, field, value) => {
    const sip = state.sips.find(s => s.id === id);
    if (sip) sip[field] = value;
  };

  const removeSIP = (id) => {
    state.sips = state.sips.filter(s => s.id !== id);
    document.querySelector('.ob-content-inner').innerHTML = renderStep(3);
  };

  return { init, nextStep, prevStep, toggleGoal, updateGoalField, toggleAsset, updateAssetField, removeAsset, addSIP, updateSIPField, removeSIP, ASSET_TYPES, GOAL_TYPES };
})();
