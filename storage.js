// StorageModule — versioned localStorage abstraction
const StorageModule = (() => {
  const VERSION = '1.0.0';
  const KEY = 'wealthpath_data';

  const defaults = () => ({
    version: VERSION,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    profile: null,
    goals: [],
    portfolio: [],
    sips: [],
    settings: {
      generalInflation: 0.06,
      educationInflation: 0.07,
      marriageInflation: 0.06,
      retirementInflation: 0.06,
      epfReturn: 0.07,
      npsReturn: 0.09,
      mfEquityReturn: 0.08,
      mfAggressiveReturn: 0.12,
      ppfReturn: 0.071,
      ssyReturn: 0.082,
      goldReturn: 0.03,
      debtReturn: 0.075,
      postRetirementReturn: 0.07,
      swr: 0.04,
      sipStepUp: 0.10,
      currency: 'INR',
      currencySymbol: '₹',
      currencyUnit: 'L', // Lakhs
      currencyDivisor: 100000
    },
    onboardingComplete: false,
    lastActiveModule: 'dashboard'
  });

  const load = () => {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      // Merge with defaults for forward compatibility
      return { ...defaults(), ...data, settings: { ...defaults().settings, ...data.settings } };
    } catch (e) { return null; }
  };

  const save = (data) => {
    const toSave = { ...data, updatedAt: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(toSave));
    return toSave;
  };

  const init = () => {
    const existing = load();
    if (existing) return existing;
    const fresh = defaults();
    save(fresh);
    return fresh;
  };

  const update = (path, value) => {
    const data = load() || defaults();
    const keys = path.split('.');
    let obj = data;
    for (let i = 0; i < keys.length - 1; i++) {
      if (!obj[keys[i]]) obj[keys[i]] = {};
      obj = obj[keys[i]];
    }
    obj[keys[keys.length - 1]] = value;
    return save(data);
  };

  const reset = () => {
    localStorage.removeItem(KEY);
    return init();
  };

  const exportData = () => JSON.stringify(load(), null, 2);

  const importData = (jsonStr) => {
    try {
      const data = JSON.parse(jsonStr);
      save(data);
      return true;
    } catch (e) { return false; }
  };

  return { init, load, save, update, reset, exportData, importData };
})();
