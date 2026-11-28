/* ============================================
   TELEGRAM MINI APP: МАЙНИНГ ФЕРМА
   ============================================ */

const tg = window.Telegram.WebApp;
tg.expand();
tg.ready();

// ============================================
// ЗВУКОВАЯ СИСТЕМА (Web Audio API — без файлов!)
// ============================================

let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playTone(frequency, duration, type = 'sine', volume = 0.3) {
    if (!gameState.settings.sound) return;
    if (!audioCtx) return;
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = type;
    osc.frequency.value = frequency;
    
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

function soundClick() {
    playTone(800, 0.05, 'square', 0.15);
}

function soundCoin() {
    playTone(1200, 0.1, 'sine', 0.2);
    setTimeout(() => playTone(1600, 0.15, 'sine', 0.2), 50);
}

function soundBuy() {
    playTone(523, 0.1, 'sine', 0.2);
    setTimeout(() => playTone(659, 0.1, 'sine', 0.2), 80);
    setTimeout(() => playTone(784, 0.2, 'sine', 0.2), 160);
}

function soundError() {
    playTone(200, 0.2, 'sawtooth', 0.2);
    setTimeout(() => playTone(150, 0.3, 'sawtooth', 0.2), 100);
}

function soundSuccess() {
    playTone(523, 0.1, 'sine', 0.2);
    setTimeout(() => playTone(659, 0.1, 'sine', 0.2), 100);
    setTimeout(() => playTone(784, 0.1, 'sine', 0.2), 200);
    setTimeout(() => playTone(1047, 0.25, 'sine', 0.25), 300);
}

function soundMine() {
    playTone(150, 0.15, 'square', 0.25);
    playTone(80, 0.2, 'sawtooth', 0.15);
}

function soundCool() {
    if (!audioCtx || !gameState.settings.sound) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1000, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, audioCtx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.3);
}

// ============================================
// ДАННЫЕ ИГРЫ
// ============================================

const GPU_CATALOG = [
    { id: 'gtx1060', name: 'GTX 1060', icon: '🖥️', price: 50, hashrate: 0.5, heat: 2 },
    { id: 'gtx1660', name: 'GTX 1660', icon: '🖥️', price: 120, hashrate: 1.2, heat: 3 },
    { id: 'rtx2060', name: 'RTX 2060', icon: '🖥️', price: 280, hashrate: 2.5, heat: 4 },
    { id: 'rtx3060', name: 'RTX 3060', icon: '🖥️', price: 500, hashrate: 5, heat: 6 },
    { id: 'rtx3080', name: 'RTX 3080', icon: '🖥️', price: 1200, hashrate: 12, heat: 9 },
    { id: 'rtx4090', name: 'RTX 4090', icon: '🖥️', price: 3500, hashrate: 35, heat: 15 },
    { id: 'asic_s9', name: 'ASIC S9', icon: '⚙️', price: 800, hashrate: 20, heat: 12 },
    { id: 'asic_s19', name: 'ASIC S19 Pro', icon: '⚙️', price: 5000, hashrate: 150, heat: 25 }
];

const UPGRADE_CATALOG = [
    { id: 'cooler_basic', name: 'Базовый кулер', icon: '❄️', price: 100, effect: 'heat_reduce', value: 10, desc: 'Снижает нагрев на 10%' },
    { id: 'cooler_advanced', name: 'Жидкостное охлаждение', icon: '💧', price: 500, effect: 'heat_reduce', value: 25, desc: 'Снижает нагрев на 25%' },
    { id: 'slot_expansion', name: 'Расширение слотов', icon: '🔌', price: 300, effect: 'add_slot', value: 1, desc: '+1 слот для видеокарты' },
    { id: 'psu_upgrade', name: 'Мощный БП', icon: '🔋', price: 400, effect: 'efficiency', value: 10, desc: '+10% к эффективности' }
];

const COIN_CATALOG = {
    BTC: { name: 'Bitcoin', symbol: '₿', basePrice: 65000, volatility: 0.02 },
    ETH: { name: 'Ethereum', symbol: 'Ξ', basePrice: 3500, volatility: 0.03 },
    TON: { name: 'Toncoin', symbol: '💎', basePrice: 5.5, volatility: 0.05 },
    DOGE: { name: 'Dogecoin', symbol: '🐕', basePrice: 0.15, volatility: 0.08 }
};

// ============================================
// СОСТОЯНИЕ ИГРЫ
// ============================================

let gameState = {
    usd: 100,
    coins: { BTC: 0, ETH: 0, TON: 0, DOGE: 0 },
    currentCoin: 'BTC',
    gpus: [],
    upgrades: [],
    temperature: 35,
    totalEarned: 0,
    totalClicks: 0,
    playTime: 0,
    lastSave: Date.now(),
    coinPrices: { BTC: 65000, ETH: 3500, TON: 5.5, DOGE: 0.15 },
    priceHistory: { BTC: [], ETH: [], TON: [], DOGE: [] },
    settings: { animations: true, vibration: true, sound: true }
};

// ============================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ============================================

function formatMoney(amount) { return '$' + amount.toFixed(2); }
function formatCoin(amount) { return amount.toFixed(8); }
function formatHashrate(mh) { return mh >= 1000 ? (mh / 1000).toFixed(2) + ' GH/s' : mh.toFixed(2) + ' MH/s'; }
function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}ч ${m}м`;
}

function haptic(type = 'light') {
    if (gameState.settings.vibration && tg.HapticFeedback) {
        if (type === 'light') tg.HapticFeedback.impactOccurred('light');
        else if (type === 'medium') tg.HapticFeedback.impactOccurred('medium');
        else if (type === 'success') tg.HapticFeedback.notificationOccurred('success');
        else if (type === 'error') tg.HapticFeedback.notificationOccurred('error');
    }
}

function showFloatingNumber(x, y, text, isNegative = false) {
    const container = document.getElementById('floatingNumbers');
    const el = document.createElement('div');
    el.className = 'floating-number' + (isNegative ? ' minus' : '');
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    container.appendChild(el);
    setTimeout(() => el.remove(), 1500);
}

// ============================================
// РАСЧЁТЫ
// ============================================

function calculateHashrate() {
    let total = 0;
    gameState.gpus.forEach(gpuItem => {
        const gpu = GPU_CATALOG.find(g => g.id === gpuItem.id);
        if (gpu) total += gpu.hashrate * gpuItem.count;
    });
    const efficiencyUpgrade = gameState.upgrades.find(u => u.id === 'psu_upgrade');
    if (efficiencyUpgrade) total *= (1 + efficiencyUpgrade.count * 0.1);
    if (gameState.temperature >= 90) total *= 0.5;
    return total;
}

function calculateHeat() {
    let total = 0;
    gameState.gpus.forEach(gpuItem => {
        const gpu = GPU_CATALOG.find(g => g.id === gpuItem.id);
        if (gpu) total += gpu.heat * gpuItem.count;
    });
    const basicCooler = gameState.upgrades.find(u => u.id === 'cooler_basic');
    const advCooler = gameState.upgrades.find(u => u.id === 'cooler_advanced');
    let reduction = 0;
    if (basicCooler) reduction += basicCooler.count * 10;
    if (advCooler) reduction += advCooler.count * 25;
    total *= (1 - reduction / 100);
    return Math.max(0, total);
}

function calculateSlots() {
    let slots = 3;
    const slotUpgrade = gameState.upgrades.find(u => u.id === 'slot_expansion');
    if (slotUpgrade) slots += slotUpgrade.count;
    return slots;
}

function getNextPrice(basePrice, ownedCount) {
    return basePrice * Math.pow(1.15, ownedCount);
}

// ============================================
// СОХРАНЕНИЕ / ЗАГРУЗКА
// ============================================

function saveGame() {
    gameState.lastSave = Date.now();
    localStorage.setItem('miningFarmSave', JSON.stringify(gameState));
}

function loadGame() {
    const saved = localStorage.getItem('miningFarmSave');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            gameState = { ...gameState, ...parsed };
            return true;
        } catch (e) {
            console.error('Ошибка загрузки:', e);
        }
    }
    return false;
}

function resetGame() {
    localStorage.removeItem('miningFarmSave');
    location.reload();
}

// ============================================
// РЕНДЕРИНГ
// ============================================

function updateHeader() {
    document.getElementById('usdBalance').textContent = formatMoney(gameState.usd);
    document.getElementById('coinSymbol').textContent = gameState.currentCoin;
    document.getElementById('coinBalance').textContent = formatCoin(gameState.coins[gameState.currentCoin]);
    document.getElementById('hashrate').textContent = formatHashrate(calculateHashrate());
    
    const tempEl = document.getElementById('tempValue');
    tempEl.textContent = Math.floor(gameState.temperature) + '°C';
    
    tempEl.className = 'stat-value temp-value';
    if (gameState.temperature >= 90) tempEl.classList.add('hot');
    else if (gameState.temperature >= 70) tempEl.classList.add('warning');
    
    const tempBar = document.getElementById('tempBarFill');
    const tempPercent = ((gameState.temperature - 35) / 65) * 100;
    tempBar.style.width = Math.max(0, Math.min(100, tempPercent)) + '%';
    
    tempBar.className = 'temp-bar-fill';
    if (gameState.temperature >= 90) tempBar.classList.add('danger');
    else if (gameState.temperature >= 70) tempBar.classList.add('warning');
}

function renderFarm() {
    const slotsContainer = document.getElementById('farmSlots');
    const slots = calculateSlots();
    
    slotsContainer.innerHTML = '';
    
    gameState.gpus.forEach(gpuItem => {
        const gpu = GPU_CATALOG.find(g => g.id === gpuItem.id);
        if (!gpu) return;
        for (let i = 0; i < gpuItem.count; i++) {
            const slot = document.createElement('div');
            slot.className = 'gpu-slot working';
            if (gameState.temperature >= 90) slot.classList.add('overheating');
            slot.innerHTML = `
                <div class="cooler"></div>
                <span class="gpu-icon">${gpu.icon}</span>
                <div class="gpu-name">${gpu.name}</div>
                <div class="gpu-hashrate">${gpu.hashrate} MH/s</div>
            `;
            slotsContainer.appendChild(slot);
        }
    });
    
    const usedSlots = gameState.gpus.reduce((sum, g) => sum + g.count, 0);
    for (let i = usedSlots; i < slots; i++) {
        const emptySlot = document.createElement('div');
        emptySlot.className = 'empty-slot';
        emptySlot.innerHTML = `<div class="empty-slot-icon">🔲</div><div class="empty-slot-text">Пустой слот</div>`;
        slotsContainer.appendChild(emptySlot);
    }
}

function renderShop() {
    const gpuShop = document.getElementById('gpuShop');
    const upgradeShop = document.getElementById('upgradeShop');
    
    gpuShop.innerHTML = '';
    GPU_CATALOG.forEach(gpu => {
        const owned = gameState.gpus.find(g => g.id === gpu.id);
        const ownedCount = owned ? owned.count : 0;
        const price = getNextPrice(gpu.price, ownedCount);
        const canAfford = gameState.usd >= price;
        
        const item = document.createElement('div');
        item.className = 'shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${gpu.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-name">${gpu.name}</div>
                <div class="shop-item-stats">
                    <span class="shop-item-stat hashrate">⚡ ${gpu.hashrate} MH/s</span>
                    <span class="shop-item-stat heat">🌡️ ${gpu.heat}°/с</span>
                </div>
                ${ownedCount > 0 ? `<div class="shop-item-owned">Куплено: ${ownedCount}</div>` : ''}
            </div>
            <button class="shop-item-buy" ${!canAfford ? 'disabled' : ''}>${formatMoney(price)}</button>
        `;
        item.querySelector('.shop-item-buy').addEventListener('click', (e) => buyGPU(gpu.id, e));
        gpuShop.appendChild(item);
    });
    
    upgradeShop.innerHTML = '';
    UPGRADE_CATALOG.forEach(upgrade => {
        const owned = gameState.upgrades.find(u => u.id === upgrade.id);
        const ownedCount = owned ? owned.count : 0;
        const price = getNextPrice(upgrade.price, ownedCount);
        const canAfford = gameState.usd >= price;
        
        const item = document.createElement('div');
        item.className = 'shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${upgrade.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-name">${upgrade.name}</div>
                <div class="shop-item-stats"><span class="shop-item-stat">🔧 ${upgrade.desc}</span></div>
                ${ownedCount > 0 ? `<div class="shop-item-owned">Куплено: ${ownedCount}</div>` : ''}
            </div>
            <button class="shop-item-buy" ${!canAfford ? 'disabled' : ''}>${formatMoney(price)}</button>
        `;
        item.querySelector('.shop-item-buy').addEventListener('click', (e) => buyUpgrade(upgrade.id, e));
        upgradeShop.appendChild(item);
    });
}

function renderExchange() {
    const selector = document.getElementById('coinSelector');
    selector.innerHTML = '';
    
    Object.keys(COIN_CATALOG).forEach(coinKey => {
        const coin = COIN_CATALOG[coinKey];
        const btn = document.createElement('button');
        btn.className = 'coin-btn' + (gameState.currentCoin === coinKey ? ' active' : '');
        btn.innerHTML = `<div class="coin-btn-symbol">${coin.symbol}</div><div class="coin-btn-name">${coinKey}</div>`;
        btn.addEventListener('click', () => switchCoin(coinKey));
        selector.appendChild(btn);
    });
    
    const currentPrice = gameState.coinPrices[gameState.currentCoin];
    const history = gameState.priceHistory[gameState.currentCoin];
    const prevPrice = history.length > 1 ? history[history.length - 2] : currentPrice;
    const change = ((currentPrice - prevPrice) / prevPrice) * 100;
    
    document.getElementById('exchangeCoinName').textContent = COIN_CATALOG[gameState.currentCoin].name;
    document.getElementById('exchangeRate').textContent = formatMoney(currentPrice);
    
    const changeEl = document.getElementById('exchangeChange');
    changeEl.textContent = (change >= 0 ? '+' : '') + change.toFixed(2) + '%';
    changeEl.className = 'exchange-change ' + (change >= 0 ? 'positive' : 'negative');
    
    document.getElementById('minedAmount').textContent = formatCoin(gameState.coins[gameState.currentCoin]);
    document.getElementById('minedValue').textContent = formatMoney(gameState.coins[gameState.currentCoin] * currentPrice);
    
    drawPriceChart();
}

function drawPriceChart() {
    const canvas = document.getElementById('priceChart');
    const ctx = canvas.getContext('2d');
    const history = gameState.priceHistory[gameState.currentCoin];
    
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);
    
    const width = rect.width;
    const height = rect.height;
    
    ctx.clearRect(0, 0, width, height);
    
    if (history.length < 2) return;
    
    const min = Math.min(...history);
    const max = Math.max(...history);
    const range = max - min || 1;
    
    ctx.beginPath();
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    
    history.forEach((price, i) => {
        const x = (i / (history.length - 1)) * width;
        const y = height - ((price - min) / range) * (height - 20) - 10;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    
    ctx.stroke();
    
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, 'rgba(0, 255, 136, 0.3)');
    gradient.addColorStop(1, 'rgba(0, 255, 136, 0)');
    ctx.fillStyle = gradient;
    ctx.fill();
}

function renderSettings() {
    document.getElementById('toggleAnimations').checked = gameState.settings.animations;
    document.getElementById('toggleVibration').checked = gameState.settings.vibration;
    document.getElementById('toggleSound').checked = gameState.settings.sound;
    
    document.getElementById('statTotalEarned').textContent = formatMoney(gameState.totalEarned);
    document.getElementById('statTotalClicks').textContent = gameState.totalClicks;
    document.getElementById('statPlayTime').textContent = formatTime(gameState.playTime);
    document.getElementById('statGpuCount').textContent = gameState.gpus.reduce((sum, g) => sum + g.count, 0);
}

// ============================================
// ДЕЙСТВИЯ
// ============================================

function handleMineClick(e) {
    initAudio();
    haptic('medium');
    soundMine();
    gameState.totalClicks++;
    
    const hashrate = calculateHashrate();
    const bonus = hashrate * 0.1;
    
    if (bonus > 0) {
        gameState.coins[gameState.currentCoin] += bonus;
        const rect = e.target.getBoundingClientRect();
        showFloatingNumber(rect.left + rect.width / 2, rect.top, '+' + formatCoin(bonus) + ' ' + gameState.currentCoin);
    }
    
    gameState.temperature = Math.min(100, gameState.temperature + 2);
    updateHeader();
}

function handleCoolClick() {
    initAudio();
    haptic('light');
    soundCool();
    gameState.temperature = Math.max(35, gameState.temperature - 30);
    updateHeader();
    renderFarm();
}

function buyGPU(gpuId, e) {
    initAudio();
    const gpu = GPU_CATALOG.find(g => g.id === gpuId);
    if (!gpu) return;
    
    const owned = gameState.gpus.find(g => g.id === gpuId);
    const ownedCount = owned ? owned.count : 0;
    const price = getNextPrice(gpu.price, ownedCount);
    
    if (gameState.usd < price) {
        haptic('error');
        soundError();
        return;
    }
    
    if (calculateSlots() <= gameState.gpus.reduce((sum, g) => sum + g.count, 0)) {
        haptic('error');
        soundError();
        alert('Нет свободных слотов! Купите расширение.');
        return;
    }
    
    gameState.usd -= price;
    
    if (owned) owned.count++;
    else gameState.gpus.push({ id: gpuId, count: 1 });
    
    haptic('success');
    soundBuy();
    
    const rect = e.target.getBoundingClientRect();
    showFloatingNumber(rect.left, rect.top, '-' + formatMoney(price), true);
    
    saveGame();
    updateHeader();
    renderShop();
    renderFarm();
}

function buyUpgrade(upgradeId, e) {
    initAudio();
    const upgrade = UPGRADE_CATALOG.find(u => u.id === upgradeId);
    if (!upgrade) return;
    
    const owned = gameState.upgrades.find(u => u.id === upgradeId);
    const ownedCount = owned ? owned.count : 0;
    const price = getNextPrice(upgrade.price, ownedCount);
    
    if (gameState.usd < price) {
        haptic('error');
        soundError();
        return;
    }
    
    gameState.usd -= price;
    
    if (owned) owned.count++;
    else gameState.upgrades.push({ id: upgradeId, count: 1 });
    
    haptic('success');
    soundBuy();
    
    const rect = e.target.getBoundingClientRect();
    showFloatingNumber(rect.left, rect.top, '-' + formatMoney(price), true);
    
    saveGame();
    updateHeader();
    renderShop();
    renderFarm();
}

function switchCoin(coinKey) {
    initAudio();
    haptic('light');
    soundClick();
    gameState.currentCoin = coinKey;
    renderExchange();
    updateHeader();
}

function sellAll() {
    initAudio();
    const coinAmount = gameState.coins[gameState.currentCoin];
    if (coinAmount <= 0) {
        haptic('error');
        soundError();
        return;
    }
    
    const price = gameState.coinPrices[gameState.currentCoin];
    const earned = coinAmount * price;
    
    gameState.usd += earned;
    gameState.totalEarned += earned;
    gameState.coins[gameState.currentCoin] = 0;
    
    haptic('success');
    soundSuccess();
    saveGame();
    updateHeader();
    renderExchange();
}

// ============================================
// КУРСЫ МОНЕТ
// ============================================

function updateCoinPrices() {
    Object.keys(COIN_CATALOG).forEach(coinKey => {
        const coin = COIN_CATALOG[coinKey];
        const currentPrice = gameState.coinPrices[coinKey];
        const change = (Math.random() - 0.5) * 2 * coin.volatility;
        const newPrice = currentPrice * (1 + change);
        gameState.coinPrices[coinKey] = Math.max(coin.basePrice * 0.5, newPrice);
        
        if (!gameState.priceHistory[coinKey]) gameState.priceHistory[coinKey] = [];
        gameState.priceHistory[coinKey].push(gameState.coinPrices[coinKey]);
        if (gameState.priceHistory[coinKey].length > 30) gameState.priceHistory[coinKey].shift();
    });
    renderExchange();
}

// ============================================
// ИГРОВОЙ ЦИКЛ
// ============================================

let lastTick = Date.now();

function gameTick() {
    const now = Date.now();
    const delta = (now - lastTick) / 1000;
    lastTick = now;
    
    const hashrate = calculateHashrate();
    if (hashrate > 0) {
        const earned = hashrate * delta;
        gameState.coins[gameState.currentCoin] += earned;
    }
    
    const heat = calculateHeat();
    gameState.temperature += heat * delta * 0.1;
    gameState.temperature -= 0.5 * delta;
    gameState.temperature = Math.max(35, Math.min(100, gameState.temperature));
    
    gameState.playTime += delta;
    updateHeader();
}

// ============================================
// ОФФЛАЙН-ДОХОД
// ============================================

function checkOfflineEarnings() {
    const now = Date.now();
    const offlineSeconds = (now - gameState.lastSave) / 1000;
    
    if (offlineSeconds > 60) {
        const hashrate = calculateHashrate();
        const offlineEarnings = hashrate * offlineSeconds * 0.5;
        
        if (offlineEarnings > 0) {
            gameState.coins[gameState.currentCoin] += offlineEarnings;
            document.getElementById('offlineTime').textContent = formatTime(offlineSeconds);
            document.getElementById('offlineReward').textContent = formatCoin(offlineEarnings) + ' ' + gameState.currentCoin;
            document.getElementById('offlineModal').classList.add('active');
            haptic('success');
            soundSuccess();
        }
    }
}

// ============================================
// ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК
// ============================================

function switchTab(tabName) {
    initAudio();
    haptic('light');
    soundClick();
    
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    
    document.getElementById('tab-' + tabName).classList.add('active');
    document.querySelector(`.tab-btn[data-tab="${tabName}"]`).classList.add('active');
    
    if (tabName === 'farm') renderFarm();
    else if (tabName === 'shop') renderShop();
    else if (tabName === 'exchange') renderExchange();
    else if (tabName === 'settings') renderSettings();
}

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================

function init() {
    const loaded = loadGame();
    
    Object.keys(COIN_CATALOG).forEach(coinKey => {
        if (!gameState.priceHistory[coinKey] || gameState.priceHistory[coinKey].length === 0) {
            gameState.priceHistory[coinKey] = [gameState.coinPrices[coinKey]];
        }
    });
    
    if (loaded) checkOfflineEarnings();
    
    if (!gameState.settings.animations) document.body.classList.add('no-animations');
    
    updateHeader();
    renderFarm();
    
    document.getElementById('mineBtn').addEventListener('click', handleMineClick);
    document.getElementById('coolBtn').addEventListener('click', handleCoolClick);
    document.getElementById('sellBtn').addEventListener('click', sellAll);
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    
    document.getElementById('toggleAnimations').addEventListener('change', (e) => {
        gameState.settings.animations = e.target.checked;
        document.body.classList.toggle('no-animations', !e.target.checked);
        haptic('light');
        soundClick();
        saveGame();
    });
    
    document.getElementById('toggleVibration').addEventListener('change', (e) => {
        gameState.settings.vibration = e.target.checked;
        haptic('light');
        soundClick();
        saveGame();
    });
    
    document.getElementById('toggleSound').addEventListener('change', (e) => {
        gameState.settings.sound = e.target.checked;
        if (e.target.checked) {
            initAudio();
            soundClick();
        }
        haptic('light');
        saveGame();
    });
    
    document.getElementById('resetBtn').addEventListener('click', () => {
        document.getElementById('resetModal').classList.add('active');
        haptic('medium');
        soundClick();
    });
    
    document.getElementById('resetCancelBtn').addEventListener('click', () => {
        document.getElementById('resetModal').classList.remove('active');
        haptic('light');
        soundClick();
    });
    
    document.getElementById('resetConfirmBtn').addEventListener('click', () => {
        haptic('success');
        soundSuccess();
        resetGame();
    });
    
    document.getElementById('offlineClaimBtn').addEventListener('click', () => {
        document.getElementById('offlineModal').classList.remove('active');
        haptic('success');
        soundSuccess();
        updateHeader();
    });
    
    setInterval(gameTick, 1000);
    setInterval(updateCoinPrices, 10000);
    setInterval(saveGame, 5000);
    window.addEventListener('beforeunload', saveGame);
    
    console.log('🚀 Майнинг Ферма запущена!');
}

init();