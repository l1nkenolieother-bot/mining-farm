(function () {
  'use strict';

  const TG = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  const query = new URLSearchParams(location.search);
  const initData = (TG && TG.initData) || query.get('init_data') || '';
  const STORAGE_KEY = 'arbuz_mining_farm_local';
  const GAME_MIN_PER_SEC = 5;
  const BILL_SECONDS = 12;
  const REAL_SECONDS_PER_GAME_DAY = 1440 / GAME_MIN_PER_SEC;
  const TARIFF = 0.12;
  const PRICE_TICK_MS = 120000;
  const MAX_GPU = 6;
  const MAX_ASIC = 4;
  const MAX_COOL = 6;

  const COINS = {
    BTC: { name: 'Bitcoin', unit: 'TH/s', network: 6.2e8, reward: 6.25, blocks: 144, base: 62000, decimals: 8, glyph: '₿' },
    RVN: { name: 'Ravencoin', unit: 'MH/s', network: 4.2e6, reward: 2500, blocks: 1440, base: 0.018, decimals: 4, glyph: 'R' },
    KAS: { name: 'Kaspa', unit: 'MH/s', network: 5.5e8, reward: 110, blocks: 86400, base: 0.16, decimals: 3, glyph: 'K' },
    XMR: { name: 'Monero', unit: 'H/s', network: 2.6e9, reward: 0.62, blocks: 720, base: 205, decimals: 6, glyph: 'X' }
  };

  const CATALOG = {
    gpu: [
      { id: 'gtx1660s', name: 'GTX 1660 Super 6GB', brand: 'NVIDIA', glyph: '▤', price: 120, power: 125, heat: 7, rvn: 20, kas: 150, tier: 1 },
      { id: 'rtx2060', name: 'RTX 2060 6GB', brand: 'NVIDIA', glyph: '▤', price: 190, power: 160, heat: 9, rvn: 17, kas: 230, tier: 1 },
      { id: 'rx580', name: 'RX 580 8GB', brand: 'AMD', glyph: '▤', price: 90, power: 150, heat: 11, rvn: 18, kas: 100, tier: 1 },
      { id: 'rx5700xt', name: 'RX 5700 XT', brand: 'AMD', glyph: '▤', price: 240, power: 225, heat: 13, rvn: 31, kas: 420, tier: 1 },
      { id: 'rx6600xt', name: 'RX 6600 XT', brand: 'AMD', glyph: '▤', price: 280, power: 160, heat: 8, rvn: 24, kas: 480, tier: 2 },
      { id: 'rtx3060ti', name: 'RTX 3060 Ti', brand: 'NVIDIA', glyph: '▤', price: 430, power: 200, heat: 9, rvn: 26, kas: 560, tier: 2 },
      { id: 'rx6800', name: 'RX 6800', brand: 'AMD', glyph: '▤', price: 470, power: 250, heat: 12, rvn: 38, kas: 760, tier: 2 },
      { id: 'rtx4070', name: 'RTX 4070', brand: 'NVIDIA', glyph: '▤', price: 620, power: 200, heat: 8, rvn: 42, kas: 900, tier: 2 },
      { id: 'rtx3080', name: 'RTX 3080', brand: 'NVIDIA', glyph: '▤', price: 720, power: 320, heat: 14, rvn: 45, kas: 950, tier: 2 },
      { id: 'rx7900xtx', name: 'RX 7900 XTX', brand: 'AMD', glyph: '▤', price: 1100, power: 355, heat: 15, rvn: 70, kas: 1650, tier: 2 },
      { id: 'rtx4090', name: 'RTX 4090', brand: 'NVIDIA', glyph: '▤', price: 1650, power: 450, heat: 16, rvn: 90, kas: 2050, tier: 2 }
    ],
    cpu: [
      { id: 'athlon', name: 'Athlon X4 860K', brand: 'Starter', glyph: '▣', price: 0, power: 65, heat: 8, xmr: 400, tier: 0 },
      { id: 'r5_3600', name: 'Ryzen 5 3600', brand: 'AMD', glyph: '▣', price: 120, power: 65, heat: 8, xmr: 2000, tier: 1 },
      { id: 'r7_5800x', name: 'Ryzen 7 5800X', brand: 'AMD', glyph: '▣', price: 260, power: 105, heat: 11, xmr: 3800, tier: 2 },
      { id: 'r9_7950x', name: 'Ryzen 9 7950X', brand: 'AMD', glyph: '▣', price: 560, power: 170, heat: 15, xmr: 6800, tier: 3 }
    ],
    psu: [
      { id: 'psu500', name: '500W Bronze', brand: 'БП', glyph: '▥', price: 60, watt: 500, eff: 0.82, power: 0, heat: 0 },
      { id: 'psu750', name: '750W Gold', brand: 'БП', glyph: '▥', price: 120, watt: 750, eff: 0.87, power: 0, heat: 0 },
      { id: 'psu1000', name: '1000W Platinum', brand: 'БП', glyph: '▥', price: 230, watt: 1000, eff: 0.89, power: 0, heat: 0 },
      { id: 'psu1600', name: '1600W Server Platinum', brand: 'БП', glyph: '▥', price: 460, watt: 1600, eff: 0.92, power: 0, heat: 0 },
      { id: 'psu2400', name: '2400W Server Titanium', brand: 'БП', glyph: '▥', price: 950, watt: 2400, eff: 0.94, power: 0, heat: 0 }
    ],
    cool: [
      { id: 'fan120', name: 'Вентилятор 120 мм', brand: 'Охлаждение', glyph: '◈', price: 15, cool: 4, power: 3, heat: 0 },
      { id: 'fan140', name: 'Вентилятор 140 мм', brand: 'Охлаждение', glyph: '◈', price: 25, cool: 6, power: 4, heat: 0 },
      { id: 'tower', name: 'Башенный кулер', brand: 'Охлаждение', glyph: '◈', price: 50, cool: 9, power: 5, heat: 0 },
      { id: 'aio240', name: 'СЖО 240 мм', brand: 'Охлаждение', glyph: '◈', price: 130, cool: 17, power: 12, heat: 0 },
      { id: 'aio360', name: 'СЖО 360 мм', brand: 'Охлаждение', glyph: '◈', price: 230, cool: 25, power: 18, heat: 0 }
    ],
    asic: [
      { id: 's9', name: 'Antminer S9', brand: 'ASIC · BTC', glyph: '▦', price: 300, power: 1315, heat: 55, btc: 13.5, tier: 1 },
      { id: 's19pro', name: 'Antminer S19 Pro', brand: 'ASIC · BTC', glyph: '▦', price: 2500, power: 3250, heat: 95, btc: 110, tier: 2 },
      { id: 'm30s', name: 'Whatsminer M30S++', brand: 'ASIC · BTC', glyph: '▦', price: 3200, power: 3472, heat: 100, btc: 112, tier: 2 },
      { id: 's21', name: 'Antminer S21', brand: 'ASIC · BTC', glyph: '▦', price: 6500, power: 3500, heat: 105, btc: 200, tier: 3 }
    ]
  };

  const CATS = [
    { id: 'gpu', name: 'Видеокарты' },
    { id: 'cpu', name: 'Процессоры' },
    { id: 'psu', name: 'Блоки питания' },
    { id: 'cool', name: 'Охлаждение' },
    { id: 'asic', name: 'ASIC-майнеры' }
  ];

  const QUESTS = [
    { id: 'first_rig', type: 'story', title: 'Первый риг', desc: 'Установить 2 видеокарты', goal: 2, reward: 120, progress: (s, t) => s.inv.gpu.length },
    { id: 'hash100', type: 'story', title: '100 MH/s', desc: 'Достичь 100 MH/s по Ravencoin', goal: 100, reward: 150, progress: (s, t) => t.hash.RVN },
    { id: 'cool10', type: 'daily', title: 'Холодный цех', desc: 'Удержать температуру ниже 65°C 10 минут', goal: 600, reward: 90, progress: (s) => s.coolSeconds },
    { id: 'btc001', type: 'story', title: 'Первые 0.001 BTC', desc: 'Намайнить 0.001 BTC', goal: 0.001, reward: 400, progress: (s) => s.coins.BTC },
    { id: 'asic_buy', type: 'story', title: 'Промышленный уровень', desc: 'Купить первый ASIC-майнер', goal: 1, reward: 500, progress: (s) => s.inv.asic.length },
    { id: 'psu1000', type: 'story', title: 'Мощный БП', desc: 'Установить БП от 1000 Вт', goal: 1, reward: 200, progress: (s, t) => (t.capacity >= 1000 ? 1 : 0) },
    { id: 'sell_first', type: 'daily', title: 'Первая продажа', desc: 'Продать монеты на сумму 5 $', goal: 5, reward: 60, progress: (s) => s.stats.soldUsdt },
    { id: 'uptime', type: 'daily', title: 'Бесперебойная смена', desc: 'Удержать ферму онлайн 10 минут', goal: 600, reward: 70, progress: (s, t) => (t.online ? s.onlineSeconds : 0) }
  ];

  const el = (id) => document.getElementById(id);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
  const fmt = (v, digits = 2) => Number(v || 0).toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const today = () => Math.floor(Date.now() / 86400000);

  function defOf(cat, id) {
    const list = CATALOG[cat] || [];
    return list.find((item) => item.id === id) || null;
  }

  function deepMerge(base, extra) {
    if (Array.isArray(extra)) return extra.slice();
    if (extra === null || typeof extra !== 'object') return base;
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(extra).forEach((key) => {
      const current = out[key];
      const incoming = extra[key];
      if (incoming && typeof incoming === 'object' && !Array.isArray(incoming) && current && typeof current === 'object' && !Array.isArray(current)) {
        out[key] = deepMerge(current, incoming);
      } else {
        out[key] = incoming;
      }
    });
    return out;
  }

  function defaultState() {
    const darkPreferred = (TG && TG.colorScheme === 'dark') || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const mods = {};
    const history = {};
    Object.keys(COINS).forEach((coin) => { mods[coin] = 1; history[coin] = [1]; });
    return {
      version: 1,
      usdt: 350,
      coins: { BTC: 0, RVN: 0, KAS: 0, XMR: 0 },
      inv: {
        gpu: [],
        cpu: [{ uid: 1, id: 'athlon', wear: 0 }],
        psu: [{ uid: 2, id: 'psu500', wear: 0 }],
        cool: [],
        asic: []
      },
      nextUid: 3,
      selectedCoin: 'RVN',
      settings: { theme: darkPreferred ? 'dark' : 'light', muted: true, music: true, volume: 0.35 },
      priceMods: mods,
      priceHistory: history,
      lastPriceTick: Date.now(),
      energyOwed: 0,
      energyDefault: false,
      billTimer: 0,
      elapsed: 0,
      onlineSeconds: 0,
      coolSeconds: 0,
      soldUsdt: 0,
      stats: { buys: 0, soldUsdt: 0, minedSeconds: 0 },
      questProgress: {},
      questClaimed: {},
      questReady: {},
      questDay: today(),
      log: []
    };
  }

  function sanitize(raw) {
    const base = defaultState();
    const out = deepMerge(base, raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {});
    if (!out.settings || typeof out.settings !== 'object' || Array.isArray(out.settings)) out.settings = base.settings;
    if (!out.inv || typeof out.inv !== 'object' || Array.isArray(out.inv)) out.inv = base.inv;
    if (!out.coins || typeof out.coins !== 'object' || Array.isArray(out.coins)) out.coins = base.coins;
    if (!out.priceMods || typeof out.priceMods !== 'object' || Array.isArray(out.priceMods)) out.priceMods = base.priceMods;
    if (!out.priceHistory || typeof out.priceHistory !== 'object' || Array.isArray(out.priceHistory)) out.priceHistory = base.priceHistory;
    out.version = 1;
    out.usdt = clamp(num(out.usdt, 350), 0, 1e12);
    Object.keys(COINS).forEach((coin) => {
      out.coins[coin] = clamp(num(out.coins && out.coins[coin], 0), 0, 1e15);
      out.priceMods[coin] = clamp(num(out.priceMods && out.priceMods[coin], 1), 0.7, 1.45);
      const history = out.priceHistory && out.priceHistory[coin];
      out.priceHistory[coin] = Array.isArray(history) ? history.map((v) => clamp(num(v, 1), 0.5, 2)).slice(-40) : [1];
    });
    let maxUid = 1;
    Object.keys(CATALOG).forEach((cat) => {
      const source = out.inv && out.inv[cat];
      const list = Array.isArray(source) ? source : [];
      const limit = cat === 'gpu' ? MAX_GPU : cat === 'asic' ? MAX_ASIC : cat === 'cool' ? MAX_COOL : 1;
      const clean = [];
      list.forEach((item) => {
        if (!item || !defOf(cat, item.id) || clean.length >= limit) return;
        const uid = Math.floor(num(item.uid, 0)) || ++maxUid;
        maxUid = Math.max(maxUid, uid);
        clean.push({ uid: uid, id: item.id, wear: clamp(num(item.wear, 0), 0, 1) });
      });
      out.inv[cat] = clean;
    });
    if (!out.inv.cpu.length) out.inv.cpu = [{ uid: ++maxUid, id: 'athlon', wear: 0 }];
    if (!out.inv.psu.length) out.inv.psu = [{ uid: ++maxUid, id: 'psu500', wear: 0 }];
    out.nextUid = Math.max(Math.floor(num(out.nextUid, 3)), maxUid + 1);
    if (!COINS[out.selectedCoin]) out.selectedCoin = 'RVN';
    out.settings.theme = out.settings.theme === 'dark' ? 'dark' : 'light';
    out.settings.muted = Boolean(out.settings.muted);
    out.settings.music = Boolean(out.settings.music);
    out.settings.volume = clamp(num(out.settings.volume, 0.35), 0, 1);
    out.lastPriceTick = num(out.lastPriceTick, Date.now());
    out.energyOwed = clamp(num(out.energyOwed, 0), 0, 1e9);
    out.energyDefault = Boolean(out.energyDefault);
    out.billTimer = clamp(num(out.billTimer, 0), 0, BILL_SECONDS);
    out.elapsed = clamp(num(out.elapsed, 0), 0, 1e12);
    out.onlineSeconds = clamp(num(out.onlineSeconds, 0), 0, 1e12);
    out.coolSeconds = clamp(num(out.coolSeconds, 0), 0, 1e12);
    out.soldUsdt = clamp(num(out.soldUsdt, 0), 0, 1e12);
    out.stats = out.stats && typeof out.stats === 'object' ? out.stats : { buys: 0, soldUsdt: 0, minedSeconds: 0 };
    out.stats.buys = clamp(num(out.stats.buys, 0), 0, 1e9);
    out.stats.soldUsdt = clamp(num(out.stats.soldUsdt, 0), 0, 1e12);
    out.stats.minedSeconds = clamp(num(out.stats.minedSeconds, 0), 0, 1e12);
    out.questProgress = out.questProgress && typeof out.questProgress === 'object' ? out.questProgress : {};
    out.questClaimed = out.questClaimed && typeof out.questClaimed === 'object' ? out.questClaimed : {};
    out.questReady = out.questReady && typeof out.questReady === 'object' ? out.questReady : {};
    out.questDay = Math.floor(num(out.questDay, today()));
    out.log = Array.isArray(out.log) ? out.log.slice(-30) : [];
    return out;
  }

  function priceOf(coin) {
    return COINS[coin].base * state.priceMods[coin];
  }

  function perDay(hashValue, coin) {
    const net = COINS[coin];
    return (hashValue / net.network) * net.reward * net.blocks;
  }

  function compute(s) {
    const psuDef = s.inv.psu.length ? defOf('psu', s.inv.psu[0].id) : null;
    const capacity = psuDef ? psuDef.watt : 0;
    let power = 0;
    let rawHeat = 0;
    let cooling = 0;
    const raw = { BTC: 0, RVN: 0, KAS: 0, XMR: 0 };
    const wearSum = [];
    const pushWear = (item) => wearSum.push(clamp(num(item.wear, 0), 0, 1));

    s.inv.gpu.forEach((item) => {
      const d = defOf('gpu', item.id);
      if (!d) return;
      power += d.power;
      rawHeat += d.power * 0.085 + d.heat;
      raw.RVN += d.rvn;
      if (d.tier >= 2) raw.KAS += d.kas;
      pushWear(item);
    });
    s.inv.cpu.forEach((item) => {
      const d = defOf('cpu', item.id);
      if (!d) return;
      power += d.power;
      rawHeat += d.power * 0.1 + d.heat;
      raw.XMR += d.xmr;
      pushWear(item);
    });
    s.inv.asic.forEach((item) => {
      const d = defOf('asic', item.id);
      if (!d) return;
      power += d.power;
      rawHeat += d.power * 0.12 + d.heat;
      raw.BTC += d.btc;
      pushWear(item);
    });
    s.inv.cool.forEach((item) => {
      const d = defOf('cool', item.id);
      if (!d) return;
      power += d.power;
      cooling += d.cool;
      pushWear(item);
    });

    const avgWear = wearSum.length ? wearSum.reduce((a, b) => a + b, 0) / wearSum.length : 0;
    const temp = clamp(24 + rawHeat - cooling, 24, 120);
    const throttle = temp <= 65 ? 1 : clamp(1 - (temp - 65) * 0.024, 0.25, 1);
    const wearFactor = clamp(1 - avgWear * 0.5, 0.4, 1);
    const overloaded = power > capacity;
    const tooHot = temp >= 92;
    const debt = Boolean(s.energyDefault);
    const hasWork = raw.BTC + raw.RVN + raw.KAS + raw.XMR > 0;
    const online = hasWork && !overloaded && !tooHot;
    let efficiency = throttle * wearFactor;
    if (debt) efficiency *= 0.5;
    if (!online) efficiency = 0;
    const hash = {
      BTC: raw.BTC * efficiency,
      RVN: raw.RVN * efficiency,
      KAS: raw.KAS * efficiency,
      XMR: raw.XMR * efficiency
    };
    let incomePerDay = 0;
    Object.keys(COINS).forEach((coin) => { incomePerDay += perDay(hash[coin], coin) * priceOf(coin); });
    return {
      power: power, capacity: capacity, rawHeat: rawHeat, cooling: cooling, temp: temp,
      throttle: throttle, wearFactor: wearFactor, avgWear: avgWear, overloaded: overloaded,
      tooHot: tooHot, debt: debt, online: online, hash: hash, incomePerDay: incomePerDay,
      efficiency: efficiency
    };
  }

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.musicGain = null;
      this.noiseBuffer = null;
      this.chordTimer = null;
      this.chordIndex = 0;
      this.muted = true;
      this.music = true;
      this.volume = 0.35;
    }

    ensure() {
      if (this.ctx) return true;
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.3;
      this.musicGain.connect(this.master);
      return true;
    }

    resume() {
      if (this.ensure() && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(value) {
      this.muted = value;
      if (this.ensure()) this.master.gain.setTargetAtTime(value ? 0 : this.volume, this.ctx.currentTime, 0.04);
      if (value) this.stopMusic(); else this.startMusic();
    }

    setMusic(value) {
      this.music = value;
      if (value) this.startMusic(); else this.stopMusic();
    }

    setVolume(value) {
      this.volume = value;
      if (this.ensure()) this.master.gain.setTargetAtTime(this.muted ? 0 : value, this.ctx.currentTime, 0.04);
    }

    tone(freq, duration, type, gain, destination, offset) {
      if (this.muted || !this.ensure()) return;
      const now = this.ctx.currentTime + (offset || 0);
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), now + 0.012);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(amp);
      amp.connect(destination || this.master);
      osc.start(now);
      osc.stop(now + duration + 0.03);
    }

    click() { this.tone(660, 0.07, 'sine', 0.08); }

    buy() {
      this.tone(523.25, 0.12, 'sine', 0.12, this.master, 0);
      this.tone(783.99, 0.18, 'sine', 0.1, this.master, 0.09);
    }

    collect() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.09, this.master, i * 0.075));
    }

    error() {
      this.tone(180, 0.16, 'square', 0.07, this.master, 0);
      this.tone(120, 0.22, 'square', 0.06, this.master, 0.11);
    }

    overheat() {
      this.tone(150, 0.5, 'sawtooth', 0.08, this.master, 0);
      this.tone(110, 0.6, 'sawtooth', 0.06, this.master, 0.2);
    }

    startMusic() {
      if (!this.music || this.muted || this.chordTimer || !this.ensure()) return;
      this.playChord();
      this.chordTimer = window.setInterval(() => this.playChord(), 4200);
    }

    stopMusic() {
      if (this.chordTimer) {
        window.clearInterval(this.chordTimer);
        this.chordTimer = null;
      }
    }

    playChord() {
      if (!this.ctx || this.muted || !this.music) return;
      const progressions = [
        [220, 277.18, 329.63],
        [196, 246.94, 293.66],
        [174.61, 220, 261.63],
        [164.81, 207.65, 246.94]
      ];
      const notes = progressions[this.chordIndex++ % progressions.length];
      const now = this.ctx.currentTime;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 950;
      filter.connect(this.musicGain);
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq / 2;
        osc.detune.value = (i - 1) * 5;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.7);
        gain.gain.linearRampToValueAtTime(0.0001, now + 4.1);
        osc.connect(gain);
        gain.connect(filter);
        osc.start(now);
        osc.stop(now + 4.2);
      });
      if (!this.noiseBuffer) {
        const length = Math.floor(this.ctx.sampleRate * 2);
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.04;
        this.noiseBuffer = buffer;
      }
      const vinyl = this.ctx.createBufferSource();
      const band = this.ctx.createBiquadFilter();
      const vinylGain = this.ctx.createGain();
      vinyl.buffer = this.noiseBuffer;
      vinyl.loop = true;
      band.type = 'bandpass';
      band.frequency.value = 3200;
      band.Q.value = 0.4;
      vinylGain.gain.value = 0.3;
      vinyl.connect(band);
      band.connect(vinylGain);
      vinylGain.connect(this.musicGain);
      vinyl.start(now);
      vinyl.stop(now + 4.2);
    }
  }

  const sound = new AudioEngine();
  let state = defaultState();
  let booted = false;
  let currentTab = 'farm';
  let shopCat = 'gpu';
  let chartCoin = 'RVN';
  let saveHandle = null;
  let lastTick = performance.now();
  let wasTooHot = false;

  function apiUrl() {
    const params = new URLSearchParams();
    if (initData) params.set('init_data', initData);
    else if (query.get('user_id')) params.set('user_id', query.get('user_id'));
    const suffix = params.toString();
    return '/api/state' + (suffix ? '?' + suffix : '');
  }

  function addLog(text, kind) {
    const stamp = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    state.log.push({ time: stamp, text: text, kind: kind || '' });
    if (state.log.length > 30) state.log = state.log.slice(-30);
  }

  function toast(message, kind) {
    const wrap = el('toasts');
    const node = document.createElement('div');
    node.className = 'toast' + (kind ? ' ' + kind : '');
    node.textContent = message;
    wrap.appendChild(node);
    window.setTimeout(() => node.remove(), 2600);
  }

  function markDirty(delay) {
    state.dirty = true;
    if (saveHandle) return;
    saveHandle = window.setTimeout(() => {
      saveHandle = null;
      saveNow();
    }, delay || 1500);
  }

  async function saveNow() {
    if (!booted) return;
    try {
      const response = await fetch(apiUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': initData },
        body: JSON.stringify({ state: state })
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      state.dirty = false;
      el('save-status').textContent = 'Сохранено на сервере · ' + new Date().toLocaleTimeString('ru-RU');
    } catch (error) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (ignored) {}
      el('save-status').textContent = 'Нет связи с сервером · сохранено локально';
    }
  }

  async function loadState() {
    try {
      const response = await fetch(apiUrl(), { headers: { 'X-Telegram-Init-Data': initData } });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const payload = await response.json();
      if (payload && payload.ok && payload.state) return payload.state;
    } catch (error) {
      try {
        const local = localStorage.getItem(STORAGE_KEY);
        if (local) return JSON.parse(local);
      } catch (ignored) {}
    }
    return null;
  }

  function applyTheme(theme, persist) {
    state.settings.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = state.settings.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.settings.theme === 'dark' ? '#18191a' : '#ffffff');
    el('theme-icon').textContent = state.settings.theme === 'dark' ? '☀' : '☾';
    el('switch-theme').classList.toggle('is-on', state.settings.theme === 'dark');
    if (TG && TG.setHeaderColor) TG.setHeaderColor(state.settings.theme === 'dark' ? '#18191a' : '#ffffff');
    if (TG && TG.setBackgroundColor) TG.setBackgroundColor(state.settings.theme === 'dark' ? '#18191a' : '#ffffff');
    if (persist) markDirty();
    if (currentTab === 'exchange') drawChart();
  }

  function applySoundSettings(persist) {
    el('mute-icon').textContent = state.settings.muted ? '🔇' : '🔊';
    el('switch-sound').classList.toggle('is-on', !state.settings.muted);
    el('switch-music').classList.toggle('is-on', state.settings.music);
    el('volume').value = Math.round(state.settings.volume * 100);
    el('volume-label').textContent = Math.round(state.settings.volume * 100) + '%';
    sound.muted = state.settings.muted;
    sound.music = state.settings.music;
    sound.volume = state.settings.volume;
    if (!state.settings.muted && state.settings.music) sound.startMusic(); else sound.stopMusic();
    if (persist) markDirty();
  }

  function switchTab(name) {
    if (!['farm', 'shop', 'quests', 'exchange', 'settings'].includes(name)) return;
    currentTab = name;
    document.querySelectorAll('.tab').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.tab === name));
    document.querySelectorAll('.view').forEach((view) => view.classList.toggle('is-active', view.id === 'view-' + name));
    if (name === 'shop') renderShop();
    if (name === 'quests') renderQuests();
    if (name === 'exchange') renderExchange();
    if (name === 'settings') renderSettings();
    if (TG && TG.expand) TG.expand();
    sound.click();
  }

  function renderCoinPicker() {
    el('coin-picker').innerHTML = Object.keys(COINS).map((coin) => {
      const active = state.selectedCoin === coin;
      return '<button class="coin-btn' + (active ? ' is-active' : '') + '" data-action="coin" data-coin="' + coin + '">' +
        '<b>' + COINS[coin].glyph + ' ' + coin + '</b><small>' + fmt(priceOf(coin), coin === 'RVN' ? 4 : 2) + ' $</small></button>';
    }).join('');
  }

  function renderSlots(t) {
    const slots = [];
    for (let i = 0; i < MAX_GPU; i++) {
      const item = state.inv.gpu[i];
      if (!item) {
        slots.push('<div class="slot"><span class="slot-icon">＋</span><small>слот ' + (i + 1) + '</small></div>');
        continue;
      }
      const d = defOf('gpu', item.id);
      const stress = item.wear > 0.6 ? 'hot' : t.temp > 78 ? 'warm' : '';
      slots.push('<div class="slot filled"><span class="slot-icon ' + stress + '">▤</span><b>' + d.name.replace(' NVIDIA', '') + '</b><small>' +
        fmt(d.power, 0) + ' Вт · износ ' + Math.round(item.wear * 100) + '%</small></div>');
    }
    el('rig-slots').innerHTML = slots.join('');
    el('rig-count').textContent = state.inv.gpu.length + ' / ' + MAX_GPU + ' слотов GPU';
  }

  function renderWallet() {
    el('wallet-grid').innerHTML = Object.keys(COINS).map((coin) => {
      const amount = state.coins[coin];
      const value = amount * priceOf(coin);
      return '<div class="wallet-item"><b>' + coin + '</b><span>' + fmt(amount, COINS[coin].decimals) + ' · ' + fmt(value, 2) + ' $</span></div>';
    }).join('');
    const total = Object.keys(COINS).reduce((sum, coin) => sum + state.coins[coin] * priceOf(coin), 0);
    el('collect-sum').textContent = fmt(total, 2) + ' $';
  }

  function renderLogs() {
    const lines = state.log.slice(-8).reverse();
    el('log-list').innerHTML = lines.length
      ? lines.map((line) => '<div class="log-line ' + (line.kind || '') + '"><time>' + line.time + '</time><span>' + line.text + '</span></div>').join('')
      : '<div class="log-line"><span>Журнал пуст. Купите первое железо в магазине.</span></div>';
  }

  function renderHUD(t) {
    const coin = state.selectedCoin;
    const unit = COINS[coin].unit;
    let hashText;
    if (coin === 'BTC') hashText = fmt(t.hash.BTC, 4) + ' TH/s';
    else if (coin === 'XMR') hashText = fmt(t.hash.XMR, 0) + ' H/s';
    else hashText = fmt(t.hash[coin], 1) + ' MH/s';
    el('hud-balance').textContent = fmt(state.usdt, 2) + ' $';
    el('kpi-hash').textContent = hashText;
    el('kpi-hash-unit').textContent = coin + ' · ' + COINS[coin].name;
    el('kpi-power').innerHTML = fmt(t.power, 0) + ' <small>Вт</small>';
    el('kpi-psu').textContent = 'БП ' + fmt(t.capacity, 0) + ' Вт · ' + Math.round((t.power / (t.capacity || 1)) * 100) + '% загрузка';
    el('kpi-temp').textContent = fmt(t.temp, 1) + '°C';
    el('kpi-cool').textContent = 'Охлаждение: −' + fmt(t.cooling, 0) + '° · износ ' + Math.round(t.avgWear * 100) + '%';
    el('kpi-income').textContent = fmt(t.incomePerDay, 2) + ' $';
    el('power-percent').textContent = Math.round((t.power / (t.capacity || 1)) * 100) + '%';
    el('power-bar').style.width = clamp((t.power / (t.capacity || 1)) * 100, 0, 100) + '%';
    el('power-detail').textContent = fmt(t.power, 0) + ' / ' + fmt(t.capacity, 0) + ' Вт';
    el('temp-percent').textContent = Math.round(((t.temp - 24) / 96) * 100) + '%';
    el('temp-bar').style.width = clamp(((t.temp - 24) / 96) * 100, 0, 100) + '%';
    el('temp-bar').className = t.temp >= 80 ? 'hot' : t.temp > 65 ? 'warm' : '';
    el('temp-detail').textContent = t.temp < 65 ? 'Норма до 65°C' : t.temp < 92 ? 'Троттлинг −' + Math.round((1 - t.throttle) * 100) + '%' : 'Критический перегрев';
    el('game-clock').textContent = 'Игровое время · 1 сек = ' + GAME_MIN_PER_SEC + ' мин';
    el('bill-value').textContent = fmt(state.energyOwed, 3) + ' $';
    el('bill-timer').textContent = Math.ceil(BILL_SECONDS - state.billTimer) + ' сек до списания';

    const banner = el('rig-status');
    banner.className = 'banner';
    let title;
    let desc;
    if (t.overloaded) {
      banner.classList.add('is-bad');
      title = 'Перегрузка блока питания';
      desc = 'Потребление ' + fmt(t.power, 0) + ' Вт выше мощности БП ' + fmt(t.capacity, 0) + ' Вт. Уберите железо или купите новый БП.';
    } else if (t.tooHot) {
      banner.classList.add('is-bad');
      title = 'Перегрев — риг остановлен';
      desc = fmt(t.temp, 1) + '°C. Добавьте охлаждение и дождитесь остывания.';
    } else if (t.debt) {
      banner.classList.add('is-warn');
      title = 'Не оплачен счёт за энергию';
      desc = 'Хешрейт снижен на 50%, пока есть долг ' + fmt(state.energyOwed, 3) + ' $. Пополните баланс продажей монет.';
    } else if (!t.online) {
      title = 'Риг простаивает';
      desc = 'Нет подходящего железа для выбранной монеты. Проверьте магазин и тип майнинга.';
    } else if (t.throttle < 1) {
      banner.classList.add('is-warn');
      title = 'Троттлинг по температуре';
      desc = fmt(t.temp, 1) + '°C · хешрейт снижен на ' + Math.round((1 - t.throttle) * 100) + '%. Усильте охлаждение.';
    } else {
      banner.classList.add('is-ok');
      title = 'Ферма работает стабильно';
      desc = fmt(t.hash[state.selectedCoin], state.selectedCoin === 'BTC' ? 3 : 1) + ' ' + unit + ' · ' + fmt(t.temp, 1) + '°C · ' + fmt(t.power, 0) + ' Вт';
    }
    el('status-title').textContent = title;
    el('status-desc').textContent = desc;
    renderSlots(t);
    renderWallet();
    renderLogs();
  }

  function itemTags(cat, d) {
    const tags = [];
    if (cat === 'gpu') {
      tags.push('<span class="tag">' + d.brand + '</span>');
      tags.push('<span class="tag hl">' + fmt(d.rvn, 0) + ' MH/s RVN</span>');
      tags.push('<span class="tag">' + (d.tier >= 2 ? fmt(d.kas, 0) + ' MH/s KAS' : 'KAS: не поддерживается') + '</span>');
      tags.push('<span class="tag">' + fmt(d.power, 0) + ' Вт</span>');
      tags.push('<span class="tag">+ ' + fmt(d.heat, 0) + '°C</span>');
    } else if (cat === 'cpu') {
      tags.push('<span class="tag">' + d.brand + '</span>');
      tags.push('<span class="tag hl">' + fmt(d.xmr, 0) + ' H/s XMR</span>');
      tags.push('<span class="tag">' + fmt(d.power, 0) + ' Вт</span>');
    } else if (cat === 'psu') {
      tags.push('<span class="tag hl">' + fmt(d.watt, 0) + ' Вт</span>');
      tags.push('<span class="tag">КПД ' + Math.round(d.eff * 100) + '%</span>');
    } else if (cat === 'cool') {
      tags.push('<span class="tag hl">−' + fmt(d.cool, 0) + '°C</span>');
      tags.push('<span class="tag">' + fmt(d.power, 0) + ' Вт</span>');
    } else {
      tags.push('<span class="tag">' + d.brand + '</span>');
      tags.push('<span class="tag hl">' + fmt(d.btc, 1) + ' TH/s BTC</span>');
      tags.push('<span class="tag">' + fmt(d.power, 0) + ' Вт</span>');
      tags.push('<span class="tag">+ ' + fmt(d.heat, 0) + '°C</span>');
    }
    return tags.join('');
  }

  function renderShop() {
    const limits = { gpu: MAX_GPU, cpu: 1, psu: 1, cool: MAX_COOL, asic: MAX_ASIC };
    el('shop-cats').innerHTML = CATS.map((cat) =>
      '<button class="chip' + (shopCat === cat.id ? ' is-active' : '') + '" data-action="shopcat" data-cat="' + cat.id + '">' + cat.name + '</button>'
    ).join('');

    el('shop-list').innerHTML = CATALOG[shopCat].map((d) => {
      const owned = state.inv[shopCat].filter((item) => item.id === d.id).length;
      const full = state.inv[shopCat].length >= limits[shopCat];
      const affordable = state.usdt >= d.price;
      const label = d.price === 0 ? 'Установлен' : full && shopCat !== 'cpu' && shopCat !== 'psu' ? 'Слоты заняты' : affordable ? 'Купить' : 'Нет средств';
      const disabled = d.price === 0 || (!affordable && d.price > 0) || (full && shopCat !== 'cpu' && shopCat !== 'psu');
      return '<article class="item-card">' +
        '<div class="item-glyph">' + d.glyph + '</div>' +
        '<div class="item-main"><h3>' + d.name + '</h3><div class="item-tags">' + itemTags(shopCat, d) + '</div>' +
        (owned ? '<div class="item-owned">Установлено: ' + owned + '</div>' : '') + '</div>' +
        '<div class="item-side"><span class="price">' + (d.price ? fmt(d.price, 0) + ' $' : '—') + '</span>' +
        '<button class="btn btn-primary" data-action="buy" data-cat="' + shopCat + '" data-id="' + d.id + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button></div>' +
        '</article>';
    }).join('');

    const inventory = [];
    let hasWear = false;
    Object.keys(CATALOG).forEach((cat) => {
      state.inv[cat].forEach((item) => {
        const d = defOf(cat, item.id);
        if (!d) return;
        if (item.wear > 0.005) hasWear = true;
        const sellable = cat !== 'cpu' && cat !== 'psu';
        inventory.push('<article class="item-card">' +
          '<div class="item-glyph">' + d.glyph + '</div>' +
          '<div class="item-main"><h3>' + d.name + '</h3><div class="item-tags">' + itemTags(cat, d) + '</div>' +
          '<div class="item-owned">Износ: ' + Math.round(item.wear * 100) + '%' + (item.wear > 0.6 ? ' · нужен ремонт' : '') + '</div></div>' +
          '<div class="item-side"><span class="item-owned">#' + item.uid + '</span>' +
          (sellable ? '<button class="btn btn-ghost" data-action="sell" data-cat="' + cat + '" data-uid="' + item.uid + '">Продать ' + fmt(d.price * 0.6, 0) + ' $</button>' : '<span class="item-owned">замена при покупке</span>') +
          '</div></article>');
      });
    });
    if (hasWear) {
      inventory.unshift('<button class="btn btn-ghost block" data-action="repair">Починить всё железо · ' + fmt(repairCost(), 1) + ' $</button>');
    }
    el('inventory-list').innerHTML = inventory.length ? inventory.join('') : '<div class="empty">Пусто. Купите комплектующие выше.</div>';
  }

  function repairCost() {
    let cost = 0;
    Object.keys(CATALOG).forEach((cat) => {
      state.inv[cat].forEach((item) => {
        const d = defOf(cat, item.id);
        if (d && d.price > 0) cost += item.wear * d.price * 0.5;
      });
    });
    return cost;
  }

  function renderQuests() {
    const groups = { story: [], daily: [] };
    QUESTS.forEach((q) => {
      const value = state.questProgress[q.id] || 0;
      const claimed = Boolean(state.questClaimed[q.id]);
      const ready = value >= q.goal && !claimed;
      const percent = clamp((value / q.goal) * 100, 0, 100);
      const digits = q.goal < 1 ? 6 : q.goal < 10 ? 2 : 0;
      const note = claimed ? 'Награда получена' : ready ? 'Награда доступна' : 'В процессе';
      groups[q.type].push('<article class="quest-card' + (claimed ? ' done' : '') + '">' +
        '<div class="quest-top"><div><h3>' + q.title + '</h3><p>' + q.desc + '</p></div><span class="reward">+' + q.reward + ' $</span></div>' +
        '<div class="quest-progress"><span>' + fmt(value, digits) + ' / ' + fmt(q.goal, digits) + '</span><span>' + note + '</span></div>' +
        '<div class="meter"><i style="width:' + percent + '%"></i></div>' +
        '<button class="btn ' + (ready ? 'btn-primary' : 'btn-ghost') + '" data-action="claim" data-id="' + q.id + '"' + (ready ? '' : ' disabled') + '>' +
        (claimed ? 'Выполнено' : ready ? 'Забрать награду' : 'Не выполнено') + '</button></article>');
    });
    el('quests-story').innerHTML = groups.story.join('');
    el('quests-daily').innerHTML = groups.daily.join('');
  }

  function drawChart() {
    const canvas = el('price-chart');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 700;
    const height = 150;
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const styles = getComputedStyle(document.documentElement);
    const line = styles.getPropertyValue('--accent').trim() || '#2e6b5e';
    const grid = styles.getPropertyValue('--line').trim() || '#e2e5e9';
    const data = state.priceHistory[chartCoin] || [1];
    const min = Math.min.apply(null, data);
    const max = Math.max.apply(null, data);
    const span = max - min || 0.01;
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (height / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    const points = data.map((value, i) => ({
      x: data.length === 1 ? width / 2 : (i / (data.length - 1)) * width,
      y: height - 12 - ((value - min) / span) * (height - 24)
    }));
    ctx.beginPath();
    points.forEach((point, i) => { if (i === 0) ctx.moveTo(point.x, point.y); else ctx.lineTo(point.x, point.y); });
    ctx.lineTo(points[points.length - 1].x, height);
    ctx.lineTo(points[0].x, height);
    ctx.closePath();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = line;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    points.forEach((point, i) => { if (i === 0) ctx.moveTo(point.x, point.y); else ctx.lineTo(point.x, point.y); });
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function renderExchange() {
    const price = priceOf(chartCoin);
    el('chart-title').textContent = chartCoin + ' / USDT';
    el('chart-price').textContent = fmt(price, COINS[chartCoin].decimals) + ' $';
    el('chart-coins').innerHTML = Object.keys(COINS).map((coin) =>
      '<button class="chip' + (chartCoin === coin ? ' is-active' : '') + '" data-action="chartcoin" data-coin="' + coin + '">' + coin + '</button>'
    ).join('');
    el('exchange-list').innerHTML = Object.keys(COINS).map((coin) => {
      const amount = state.coins[coin];
      const value = amount * priceOf(coin);
      return '<article class="exchange-card">' +
        '<div class="exchange-top"><h3>' + COINS[coin].glyph + ' ' + coin + ' · ' + COINS[coin].name + '</h3>' +
        '<span class="exchange-price">' + fmt(priceOf(coin), COINS[coin].decimals) + ' $</span></div>' +
        '<div class="exchange-hold">В кошельке: <b>' + fmt(amount, COINS[coin].decimals) + '</b> · <b>' + fmt(value, 2) + ' $</b></div>' +
        '<div class="exchange-actions">' +
        '<button class="btn btn-ghost" data-action="sellcoin" data-coin="' + coin + '" data-fraction="0.25"' + (amount <= 0 ? ' disabled' : '') + '>25%</button>' +
        '<button class="btn btn-ghost" data-action="sellcoin" data-coin="' + coin + '" data-fraction="0.5"' + (amount <= 0 ? ' disabled' : '') + '>50%</button>' +
        '<button class="btn btn-primary" data-action="sellcoin" data-coin="' + coin + '" data-fraction="1"' + (amount <= 0 ? ' disabled' : '') + '>Всё</button>' +
        '</div></article>';
    }).join('');
    drawChart();
  }

  function renderSettings() {
    el('save-status').textContent = state.dirty ? 'Есть несохранённые изменения…' : 'Сохранено на сервере';
    applyTheme(state.settings.theme, false);
    applySoundSettings(false);
  }

  function renderAll() {
    const t = compute(state);
    renderCoinPicker();
    renderHUD(t);
    renderShop();
    renderQuests();
    renderExchange();
    renderSettings();
  }

  function payBill() {
    if (state.energyOwed <= 0.00001) return;
    const paid = Math.min(state.usdt, state.energyOwed);
    state.usdt -= paid;
    state.energyOwed -= paid;
    if (state.energyOwed > 0.01) {
      state.energyDefault = true;
      addLog('Недостаточно USDT: долг за энергию ' + fmt(state.energyOwed, 3) + ' $', 'bad');
      sound.error();
    } else {
      state.energyOwed = 0;
      state.energyDefault = false;
      addLog('Оплачен счёт за электричество: ' + fmt(paid, 3) + ' $', 'good');
    }
    markDirty();
  }

  function updatePrices() {
    Object.keys(COINS).forEach((coin) => {
      const mod = state.priceMods[coin] * (1 + (Math.random() - 0.5) * 0.024);
      state.priceMods[coin] = clamp(mod, 0.7, 1.45);
      state.priceHistory[coin].push(state.priceMods[coin]);
      if (state.priceHistory[coin].length > 40) state.priceHistory[coin].shift();
    });
    state.lastPriceTick = Date.now();
    addLog('Курсы на бирже обновлены');
    renderCoinPicker();
    markDirty();
  }

  function checkDailyReset() {
    if (state.questDay === today()) return;
    state.questDay = today();
    QUESTS.filter((q) => q.type === 'daily').forEach((q) => {
      state.questProgress[q.id] = 0;
      state.questClaimed[q.id] = false;
      state.questReady[q.id] = false;
    });
    state.coolSeconds = 0;
    state.onlineSeconds = 0;
    state.soldUsdt = 0;
    state.stats.soldUsdt = 0;
    addLog('Новый игровой день: ежедневные задания обновлены', 'good');
    markDirty();
  }

  function updateQuests(t, dt) {
    QUESTS.forEach((q) => {
      if (state.questClaimed[q.id]) return;
      const value = q.progress(state, t);
      state.questProgress[q.id] = value;
      if (value >= q.goal && !state.questReady[q.id]) {
        state.questReady[q.id] = true;
        addLog('Задание доступно: ' + q.title, 'good');
      }
    });
    if (currentTab === 'quests') renderQuests();
  }

  function tick() {
    if (!booted) return;
    const now = performance.now();
    const dt = clamp((now - lastTick) / 1000, 0, 30);
    lastTick = now;
    if (dt <= 0) return;
    checkDailyReset();
    const t = compute(state);

    if (t.online) {
      const coin = state.selectedCoin;
      const earned = perDay(t.hash[coin], coin) * (dt / REAL_SECONDS_PER_GAME_DAY);
      state.coins[coin] += earned;
      state.stats.minedSeconds += dt;
      state.onlineSeconds += dt;
      if (t.temp < 65) state.coolSeconds += dt;
      if (t.temp > 68) {
        Object.keys(CATALOG).forEach((cat) => {
          state.inv[cat].forEach((item) => { item.wear = clamp(item.wear + (t.temp - 68) * 0.000015 * dt, 0, 1); });
        });
      }
    }

    if (t.tooHot && !wasTooHot) {
      sound.overheat();
      addLog('Перегрев: риг аварийно остановлен (' + fmt(t.temp, 1) + '°C)', 'bad');
      toast('Перегрев! Риг остановлен', 'bad');
    }
    wasTooHot = t.tooHot;

    state.energyOwed += (t.power / 1000) * TARIFF * (dt / BILL_SECONDS);
    state.billTimer += dt;
    if (state.billTimer >= BILL_SECONDS) {
      state.billTimer -= BILL_SECONDS;
      payBill();
    }
    state.elapsed += dt;
    if (Date.now() - state.lastPriceTick >= PRICE_TICK_MS) updatePrices();
    updateQuests(t, dt);
    renderHUD(t);
    const beat = Math.floor(state.elapsed);
    if (beat % 5 === 0 && currentTab === 'exchange') renderExchange();
    if (beat % 5 === 0 && currentTab === 'shop') renderShop();
    state.dirty = true;
  }

  function buy(cat, id) {
    const d = defOf(cat, id);
    if (!d || d.price <= 0) return;
    const limits = { gpu: MAX_GPU, cpu: 1, psu: 1, cool: MAX_COOL, asic: MAX_ASIC };
    if (state.inv[cat].length >= limits[cat] && cat !== 'cpu' && cat !== 'psu') {
      toast('Все слоты заняты', 'bad');
      sound.error();
      return;
    }
    if (state.usdt < d.price) {
      toast('Недостаточно USDT', 'bad');
      sound.error();
      return;
    }
    if (cat === 'cpu' || cat === 'psu') {
      const old = state.inv[cat][0];
      if (old) {
        const oldDef = defOf(cat, old.id);
        if (oldDef && oldDef.price > 0) state.usdt += oldDef.price * 0.6;
      }
      state.inv[cat] = [];
    }
    state.usdt -= d.price;
    state.inv[cat].push({ uid: state.nextUid++, id: id, wear: 0 });
    state.stats.buys++;
    addLog('Куплено: ' + d.name + ' за ' + fmt(d.price, 0) + ' $', 'good');
    sound.buy();
    toast('Куплено: ' + d.name, 'good');
    markDirty();
    const t = compute(state);
    renderHUD(t);
    renderShop();
  }

  function sellItem(cat, uid) {
    const index = state.inv[cat].findIndex((item) => item.uid === uid);
    if (index < 0) return;
    const item = state.inv[cat][index];
    const d = defOf(cat, item.id);
    if (!d || cat === 'cpu' || cat === 'psu') return;
    const refund = d.price * 0.6;
    state.inv[cat].splice(index, 1);
    state.usdt += refund;
    addLog('Продано: ' + d.name + ' · +' + fmt(refund, 0) + ' $');
    sound.click();
    toast('Продано за ' + fmt(refund, 0) + ' $', 'good');
    markDirty();
    renderHUD(compute(state));
    renderShop();
  }

  function repairAll() {
    const cost = repairCost();
    if (cost <= 0.01) {
      toast('Ремонт не требуется');
      return;
    }
    if (state.usdt < cost) {
      toast('Недостаточно USDT на ремонт', 'bad');
      sound.error();
      return;
    }
    state.usdt -= cost;
    Object.keys(CATALOG).forEach((cat) => state.inv[cat].forEach((item) => { item.wear = 0; }));
    addLog('Железо отремонтировано за ' + fmt(cost, 1) + ' $', 'good');
    sound.buy();
    toast('Ремонт завершён', 'good');
    markDirty();
    renderHUD(compute(state));
    renderShop();
  }

  function sellCoin(coin, fraction) {
    const amount = state.coins[coin] * fraction;
    if (amount <= 0) return;
    const value = amount * priceOf(coin);
    state.coins[coin] -= amount;
    if (state.coins[coin] < 1e-12) state.coins[coin] = 0;
    state.usdt += value;
    state.soldUsdt += value;
    state.stats.soldUsdt += value;
    addLog('Продажа ' + coin + ': ' + fmt(amount, COINS[coin].decimals) + ' → ' + fmt(value, 2) + ' $', 'good');
    sound.collect();
    toast('Получено ' + fmt(value, 2) + ' $', 'good');
    markDirty();
    renderHUD(compute(state));
    renderExchange();
  }

  function collectAll() {
    let total = 0;
    Object.keys(COINS).forEach((coin) => {
      total += state.coins[coin] * priceOf(coin);
      state.coins[coin] = 0;
    });
    if (total <= 0.000001) {
      toast('Нечего собирать');
      return;
    }
    state.usdt += total;
    state.soldUsdt += total;
    state.stats.soldUsdt += total;
    addLog('Сбор фермы: +' + fmt(total, 2) + ' $', 'good');
    sound.collect();
    toast('Собрано ' + fmt(total, 2) + ' $', 'good');
    markDirty();
    renderHUD(compute(state));
    renderExchange();
  }

  function claimQuest(id) {
    const q = QUESTS.find((item) => item.id === id);
    if (!q || state.questClaimed[id]) return;
    if ((state.questProgress[id] || 0) < q.goal) return;
    state.questClaimed[id] = true;
    state.usdt += q.reward;
    addLog('Награда за задание «' + q.title + '»: +' + q.reward + ' $', 'good');
    sound.collect();
    toast('Награда +' + q.reward + ' $', 'good');
    markDirty();
    renderHUD(compute(state));
    renderQuests();
  }

  function resetProgress() {
    const perform = () => {
      state = defaultState();
      addLog('Прогресс сброшен. Удачи с первой видеокартой!', 'good');
      try { localStorage.removeItem(STORAGE_KEY); } catch (ignored) {}
      markDirty();
      renderAll();
      toast('Прогресс сброшен');
    };
    if (TG && TG.showConfirm) TG.showConfirm('Сбросить весь прогресс фермы?', (ok) => { if (ok) perform(); });
    else if (window.confirm('Сбросить весь прогресс фермы?')) perform();
  }

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target || target.disabled) return;
    const action = target.dataset.action;
    sound.resume();
    if (action !== 'mute' && action !== 'theme' && !state.settings.muted) sound.click();
    if (action === 'tab') switchTab(target.dataset.tab);
    else if (action === 'coin') {
      state.selectedCoin = target.dataset.coin;
      addLog('Выбрана монета для майнинга: ' + state.selectedCoin);
      markDirty();
      renderCoinPicker();
      renderHUD(compute(state));
    } else if (action === 'shopcat') {
      shopCat = target.dataset.cat;
      renderShop();
    } else if (action === 'buy') buy(target.dataset.cat, target.dataset.id);
    else if (action === 'sell') sellItem(target.dataset.cat, Number(target.dataset.uid));
    else if (action === 'sellcoin') sellCoin(target.dataset.coin, Number(target.dataset.fraction));
    else if (action === 'repair') repairAll();
    else if (action === 'collect') collectAll();
    else if (action === 'claim') claimQuest(target.dataset.id);
    else if (action === 'chartcoin') {
      chartCoin = target.dataset.coin;
      renderExchange();
    } else if (action === 'theme') {
      applyTheme(state.settings.theme === 'dark' ? 'light' : 'dark', true);
      sound.click();
    } else if (action === 'mute') {
      state.settings.muted = !state.settings.muted;
      applySoundSettings(true);
      sound.setMuted(state.settings.muted);
      if (!state.settings.muted) sound.click();
    } else if (action === 'music') {
      state.settings.music = !state.settings.music;
      applySoundSettings(true);
      sound.setMusic(state.settings.music);
    } else if (action === 'save') {
      saveNow().then(() => toast('Прогресс сохранён', 'good'));
    } else if (action === 'reset') resetProgress();
  });

  el('volume').addEventListener('input', (event) => {
    state.settings.volume = Number(event.target.value) / 100;
    el('volume-label').textContent = event.target.value + '%';
    sound.setVolume(state.settings.volume);
    markDirty();
  });

  document.addEventListener('pointerdown', () => {
    sound.resume();
    if (!state.settings.muted && state.settings.music) sound.startMusic();
  }, { once: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveNow();
    else lastTick = performance.now();
  });

  window.addEventListener('pagehide', () => {
    const payload = JSON.stringify({ state: state });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(apiUrl(), new Blob([payload], { type: 'application/json' }));
    } else {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (ignored) {}
    }
  });

  window.addEventListener('resize', () => { if (currentTab === 'exchange') drawChart(); });

  async function boot() {
    if (TG) {
      TG.expand();
      TG.ready();
    }
    const saved = await loadState();
    state = sanitize(saved);
    applyTheme(state.settings.theme, false);
    applySoundSettings(false);
    sound.muted = state.settings.muted;
    sound.music = state.settings.music;
    sound.volume = state.settings.volume;
    renderAll();
    booted = true;
    lastTick = performance.now();
    window.setInterval(tick, 1000);
    window.setInterval(() => { if (state.dirty && !saveHandle) saveNow(); }, 10000);
    if (saved) addLog('Прогресс загружен с сервера');
    else addLog('Новая ферма создана', 'good');
    renderLogs();
  }

  boot();
})();
