// CalcEngine — pure financial calculations, no DOM dependencies
const CalcEngine = (() => {

  // FV of lump sum
  const fv = (pv, rate, years) => pv * Math.pow(1 + rate, years);

  // FV of SIP with step-up (annual, end of year)
  const fvSIP = (monthly, rate, years, stepUp = 0) => {
    let corpus = 0;
    for (let i = 0; i < years; i++) {
      const annual = monthly * Math.pow(1 + stepUp, i) * 12;
      corpus = corpus * (1 + rate) + annual / 100000; // result in lakhs
    }
    return corpus;
  };

  // Required SIP to reach target
  const requiredSIP = (targetL, currentL, rate, years, stepUp = 0, startYear = 0) => {
    // Binary search
    let lo = 0, hi = 5000000;
    for (let iter = 0; iter < 80; iter++) {
      const mid = (lo + hi) / 2;
      const result = fvSIP(mid, rate, years - startYear, stepUp) +
        (currentL > 0 ? fv(currentL, rate, years - startYear) : 0);
      if (result < targetL) lo = mid; else hi = mid;
    }
    return Math.ceil(hi / 500) * 500; // round to 500
  };

  // Inflated value of goal
  const inflatedTarget = (todayValueL, inflationRate, yearsToGoal) =>
    todayValueL * Math.pow(1 + inflationRate, yearsToGoal);

  // Required corpus for retirement (SWR)
  const retirementCorpus = (monthlyNeedL, swr = 0.04) =>
    (monthlyNeedL * 12) / swr;

  // Project a single asset forward year by year
  const projectAsset = ({ startValue, returnRate, annualContribution = 0, stopYear = Infinity, zeroAfterYear = Infinity, lumpSums = {} }, fromYear, toYear) => {
    const values = {};
    let v = startValue;
    for (let yr = fromYear; yr <= toYear; yr++) {
      if (yr > zeroAfterYear) { values[yr] = 0; continue; }
      if (yr === fromYear) { values[yr] = v; continue; }
      const contribution = yr <= stopYear ? annualContribution : 0;
      const lump = lumpSums[yr] || 0;
      v = v * (1 + returnRate) + contribution + lump;
      values[yr] = Math.max(0, v);
    }
    return values;
  };

  // Full portfolio projection
  const projectPortfolio = (data, fromYear, toYear) => {
    const { profile, portfolio, sips, settings } = data;
    if (!profile || !portfolio) return null;

    const currentYear = profile.currentYear || new Date().getFullYear();
    const retYear = currentYear + (profile.retirementAge - profile.currentAge);
    const results = {};

    for (let yr = fromYear; yr <= toYear; yr++) {
      results[yr] = {
        year: yr,
        age: profile.currentAge + (yr - currentYear),
        assets: {},
        totalGross: 0,
        totalLiabilities: 0,
        netInvestable: 0,
        freeRetirement: 0
      };
    }

    // Project each portfolio item
    let totalGrossByYear = {};
    let earmarkedByYear = {};
    let liabilitiesByYear = {};

    for (let yr = fromYear; yr <= toYear; yr++) {
      totalGrossByYear[yr] = 0;
      earmarkedByYear[yr] = 0;
      liabilitiesByYear[yr] = 0;
    }

    portfolio.forEach(asset => {
      const rate = getReturnRate(asset.type, settings);
      const annualSIP = getSIPForAsset(asset.id, sips, retYear);
      const projections = projectAsset({
        startValue: asset.currentValueL || 0,
        returnRate: rate,
        annualContribution: annualSIP,
        zeroAfterYear: asset.zeroAfterYear,
        lumpSums: asset.lumpSums || {}
      }, fromYear, toYear);

      Object.keys(projections).forEach(yr => {
        const yrNum = parseInt(yr);
        if (results[yrNum]) {
          results[yrNum].assets[asset.id] = projections[yrNum];
          if (asset.isLiability) {
            liabilitiesByYear[yrNum] += projections[yrNum];
          } else if (!asset.isHomeOffsetOnly) {
            totalGrossByYear[yrNum] += projections[yrNum];
          }
          if (asset.isEarmarked) {
            earmarkedByYear[yrNum] += projections[yrNum];
          }
        }
      });
    });

    for (let yr = fromYear; yr <= toYear; yr++) {
      results[yr].totalGross = totalGrossByYear[yr];
      results[yr].totalLiabilities = liabilitiesByYear[yr];
      results[yr].netInvestable = totalGrossByYear[yr] - liabilitiesByYear[yr];
      results[yr].freeRetirement = results[yr].netInvestable - earmarkedByYear[yr];
    }

    return results;
  };

  const getReturnRate = (type, settings) => {
    const map = {
      'EPF': settings.epfReturn,
      'NPS': settings.npsReturn,
      'MF_EQUITY': settings.mfEquityReturn,
      'MF_AGGRESSIVE': settings.mfAggressiveReturn,
      'PPF': settings.ppfReturn,
      'SSY': settings.ssyReturn,
      'GOLD': settings.goldReturn,
      'DEBT': settings.debtReturn,
      'STOCKS': 0.10,
      'REAL_ESTATE': 0.08,
      'FD': 0.065,
      'BONDS': 0.07,
      'CRYPTO': 0.15,
      'OTHER': 0.07
    };
    return map[type] || 0.07;
  };

  const getSIPForAsset = (assetId, sips, retYear) => {
    if (!sips) return 0;
    const sip = sips.find(s => s.assetId === assetId);
    if (!sip) return 0;
    // Return current year contribution in lakhs
    return sip.monthlyAmount * 12 / 100000;
  };

  // Goal funding analysis
  const analyzeGoal = (goal, data) => {
    const { profile, settings } = data;
    const currentYear = profile.currentYear || new Date().getFullYear();
    const yearsToGoal = goal.targetYear - currentYear;
    const inflRate = getInflationRate(goal.type, settings);
    const targetL = inflatedTarget(goal.todayValueL, inflRate, yearsToGoal);

    // Find existing funding sources
    const funded = goal.fundingSourceIds?.reduce((sum, id) => {
      const asset = data.portfolio?.find(a => a.id === id);
      if (!asset) return sum;
      const rate = getReturnRate(asset.type, settings);
      return sum + fv(asset.currentValueL, rate, yearsToGoal);
    }, 0) || 0;

    const gap = Math.max(0, targetL - funded);
    const sipNeeded = gap > 0 ? requiredSIP(gap, 0, settings.mfEquityReturn, yearsToGoal, settings.sipStepUp) : 0;
    const progressPct = Math.min(100, (funded / targetL) * 100);

    return { targetL, funded, gap, sipNeeded, progressPct, yearsToGoal, inflRate };
  };

  const getInflationRate = (type, settings) => {
    const map = {
      'RETIREMENT': settings.retirementInflation,
      'EDUCATION': settings.educationInflation,
      'MARRIAGE': settings.marriageInflation,
      'EMERGENCY': 0,
      'OTHER': settings.generalInflation
    };
    return map[type] || settings.generalInflation;
  };

  // Health score 0-100
  const healthScore = (data) => {
    if (!data.profile || !data.goals?.length) return 0;
    let score = 0;
    const weights = { goalsFunded: 40, sipAdequacy: 30, diversification: 20, timeline: 10 };

    // Goals funded
    const goalScores = (data.goals || []).map(g => analyzeGoal(g, data).progressPct);
    const avgGoalProgress = goalScores.length ? goalScores.reduce((a, b) => a + b, 0) / goalScores.length : 0;
    score += (avgGoalProgress / 100) * weights.goalsFunded;

    // SIP adequacy
    const totalSIP = (data.sips || []).reduce((sum, s) => sum + s.monthlyAmount, 0);
    const income = data.profile?.monthlyIncome || 1;
    const sipRate = Math.min(1, totalSIP / (income * 0.3));
    score += sipRate * weights.sipAdequacy;

    // Diversification
    const assetTypes = new Set((data.portfolio || []).map(a => a.type));
    const divScore = Math.min(1, assetTypes.size / 5);
    score += divScore * weights.diversification;

    // Timeline
    const yearsLeft = (data.profile?.retirementAge || 60) - (data.profile?.currentAge || 30);
    const timeScore = Math.min(1, yearsLeft / 20);
    score += timeScore * weights.timeline;

    return Math.round(score);
  };

  const fmt = (valueL, symbol = '₹', unit = 'L') => {
    if (valueL === null || valueL === undefined) return '—';
    if (Math.abs(valueL) >= 100) return `${symbol}${(valueL / 100).toFixed(1)} Cr`;
    if (Math.abs(valueL) >= 1) return `${symbol}${valueL.toFixed(1)}${unit}`;
    return `${symbol}${(valueL * 100000).toLocaleString('en-IN')}`;
  };

  const fmtMonthly = (monthly, symbol = '₹') => {
    if (monthly >= 100000) return `${symbol}${(monthly / 100000).toFixed(2)}L/m`;
    return `${symbol}${monthly.toLocaleString('en-IN')}/m`;
  };

  return {
    fv, fvSIP, requiredSIP, inflatedTarget, retirementCorpus,
    projectPortfolio, analyzeGoal, healthScore, getReturnRate,
    getInflationRate, fmt, fmtMonthly
  };
})();
