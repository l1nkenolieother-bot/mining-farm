/* ============================================
   TELEGRAM MINI APP: МАЙНИНГ ФЕРМА v2 ONLINE
   ============================================ */

const tg = window.Telegram.WebApp;
tg.expand();
tg.ready();

// === НАСТРОЙКИ СЕТЕВОГО СОЕДИНЕНИЯ ===
const urlParams = new URLSearchParams(window.location.search);
// Получаем ID пользователя из ссылки бота (?id=12345) или берем ID самого WebApp
const TELEGRAM_ID = parseInt(urlParams.get('id')) || tg.initDataUnsafe?.user?.id || 0;
const API_URL = 'http://localhost:8000'; // Адрес твоего локального сервера

// ============================================
// ЗВУКИ И МУЗЫКА (Web Audio API + Фоновый трек)
// ============================================
let audioCtx = null;

function initAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    // Запуск фоновой музыки при первом взаимодействии
    const bgMusic = document.getElementById('bgMusic');
    if (bgMusic && bgMusic.paused) {
        bgMusic.volume = 0.15;
        bgMusic.play().catch(() => {});
    }
}

function playTone(frequency, duration, type = 'sine', volume = 0.3) {
    if (!gameState.settings.sound || !audioCtx) return;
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

function soundClick() { playTone(800, 0.05, 'square', 0.15); }
function soundCoin() { playTone(1200, 0.1, 'sine', 0.2); setTimeout(() => playTone(1600, 0.15, 'sine', 0.2), 50); }
function soundBuy() { playTone(523, 0.1, 'sine', 0.2); setTimeout(() => playTone(659, 0.1, 'sine', 0.2), 80); setTimeout(() => playTone(784, 0.2, 'sine', 0.2), 160); }
function soundError() { playTone(200, 0.2, 'sawtooth', 0.2); setTimeout(() => playTone(150, 0.3, 'sawtooth', 0.2), 100); }
function soundSuccess() { playTone(523, 0.1, 'sine', 0.2); setTimeout(() => playTone(659, 0.1, 'sine', 0.2), 100); setTimeout(() => playTone(784, 0.1, 'sine', 0.2), 200); setTimeout(() => playTone(1047, 0.25, 'sine', 0.25), 300); }
function soundMine() { playTone(150, 0.15, 'square', 0.25); playTone(80, 0.2, 'sawtooth', 0.15); }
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
// КАТАЛОГ КОМПОНЕНТОВ
// ============================================
const NVIDIA_GPUS = [
    { id: 'gtx1060', name: 'GTX 1060 6GB', brand: 'NVIDIA', icon: '🟢', price: 50, hashrate: 0.5, heat: 2, power: 120 },
    { id: 'gtx1660', name: 'GTX 1660 Super', brand: 'NVIDIA', icon: '🟢', price: 120, hashrate: 1.2, heat: 3, power: 125 },
    { id: 'rtx2060', name: 'RTX 2060', brand: 'NVIDIA', icon: '🟢', price: 280, hashrate: 2.5, heat: 4, power: 160 },
    { id: 'rtx3060', name: 'RTX 3060 12GB', brand: 'NVIDIA', icon: '🟢', price: 500, hashrate: 5, heat: 6, power: 170 },
    { id: 'rtx3070', name: 'RTX 3070', brand: 'NVIDIA', icon: '🟢', price: 800, hashrate: 8, heat: 8, power: 220 },
    { id: 'rtx3080', name: 'RTX 3080', brand: 'NVIDIA', icon: '🟢', price: 1200, hashrate: 12, heat: 9, power: 320 },
    { id: 'rtx4070', name: 'RTX 4070', brand: 'NVIDIA', icon: '🟢', price: 2000, hashrate: 20, heat: 10, power: 200 },
    { id: 'rtx4090', name: 'RTX 4090', brand: 'NVIDIA', icon: '🟢', price: 3500, hashrate: 35, heat: 15, power: 450 }
];

const AMD_GPUS = [
    { id: 'rx580', name: 'RX 580 8GB', brand: 'AMD', icon: '🔴', price: 40, hashrate: 0.4, heat: 3, power: 185 },
    { id: 'rx5700xt', name: 'RX 5700 XT', brand: 'AMD', icon: '🔴', price: 200, hashrate: 2, heat: 5, power: 225 },
    { id: 'rx6700xt', name: 'RX 6700 XT', brand: 'AMD', icon: '🔴', price: 450, hashrate: 4.5, heat: 6, power: 230 },
    { id: 'rx6800', name: 'RX 6800', brand: 'AMD', icon: '🔴', price: 700, hashrate: 7, heat: 8, power: 250 },
    { id: 'rx6900xt', name: 'RX 6900 XT', brand: 'AMD', icon: '🔴', price: 1100, hashrate: 11, heat: 10, power: 300 },
    { id: 'rx7900xtx', name: 'RX 7900 XTX', brand: 'AMD', icon: '🔴', price: 2800, hashrate: 30, heat: 14, power: 355 }
];

const PSU_CATALOG = [
    { id: 'psu_corsair650', name: 'RM650 650W', brand: 'Corsair', icon: '🔌', price: 80, power: 650, efficiency: 5, desc: '80+ Gold' },
    { id: 'psu_corsair850', name: 'RM850x 850W', brand: 'Corsair', icon: '🔌', price: 140, power: 850, efficiency: 8, desc: '80+ Gold' },
    { id: 'psu_seasonic750', name: 'Focus GX-750', brand: 'Seasonic', icon: '🔌', price: 120, power: 750, efficiency: 7, desc: '80+ Gold' },
    { id: 'psu_evga1000', name: 'SuperNOVA 1000W', brand: 'EVGA', icon: '🔌', price: 200, power: 1000, efficiency: 10, desc: '80+ Platinum' },
    { id: 'psu_bequiet1000', name: 'Dark Power 13 1000W', brand: 'be quiet!', icon: '🔌', price: 250, power: 1000, efficiency: 12, desc: '80+ Titanium' },
    { id: 'psu_deepcool1000', name: 'PQ1000M 1000W', brand: 'DeepCool', icon: '🔌', price: 130, power: 1000, efficiency: 8, desc: '80+ Gold' }
];

const COOLER_CATALOG = [
    { id: 'cooler_arctic34', name: 'Freezer 34', brand: 'Arctic', icon: '❄️', price: 40, cooling: 15, desc: 'Воздушный' },
    { id: 'cooler_noctua', name: 'NH-D15', brand: 'Noctua', icon: '❄️', price: 100, cooling: 25, desc: 'Топ воздух' },
    { id: 'cooler_deepcool', name: 'AK620', brand: 'DeepCool', icon: '❄️', price: 60, cooling: 18, desc: 'Воздушный' },
    { id: 'cooler_corsair_h100', name: 'iCUE H100i', brand: 'Corsair', icon: '💧', price: 150, cooling: 35, desc: 'СЖО 240мм' },
    { id: 'cooler_nzxt_kraken', name: 'Kraken X63', brand: 'NZXT', icon: '💧', price: 180, cooling: 40, desc: 'СЖО 280мм' },
    { id: 'cooler_deepcool_lt720', name: 'LT720', brand: 'DeepCool', icon: '💧', price: 200, cooling: 45, desc: 'СЖО 360мм' },
    { id: 'cooler_arctic_lf2', name: 'Liquid Freezer II 360', brand: 'Arctic', icon: '💧', price: 130, cooling: 42, desc: 'СЖО 360мм' }
];

const RIG_CATALOG = [
    { id: 'rig_starter', name: 'Starter Rig', brand: 'V3ntoy', icon: '📦', price: 250, desc: 'GTX 1060 + БП 650W + кулер', gpus: ['gtx1060'], psu: 'psu_corsair650', cooler: 'cooler_arctic34' },
    { id: 'rig_mid', name: 'Mid Rig', brand: 'V3ntoy', icon: '📦', price: 1200, desc: '2× RTX 3060 + БП 850W + СЖО', gpus: ['rtx3060', 'rtx3060'], psu: 'psu_corsair850', cooler: 'cooler_corsair_h100' },
    { id: 'rig_pro', name: 'Pro Rig', brand: 'V3ntoy', icon: '📦', price: 5500, desc: '4× RTX 3080 + БП 1000W + СЖО', gpus: ['rtx3080', 'rtx3080', 'rtx3080', 'rtx3080'], psu: 'psu_evga1000', cooler: 'cooler_nzxt_kraken' },
    { id: 'rig_beast', name: 'Beast Rig', brand: 'V3ntoy', icon: '📦', price: 9000, desc: '2× RTX 4090 + БП 1000W + СЖО 360', gpus: ['rtx4090', 'rtx4090'], psu: 'psu_bequiet1000', cooler: 'cooler_deepcool_lt720' },
    { id: 'rig_amd', name: 'AMD Rig', brand: 'V3ntoy', icon: '📦', price: 3800, desc: '3× RX 6900 XT + БП 1000W', gpus: ['rx6900xt', 'rx6900xt', 'rx6900xt'], psu: 'psu_evga1000', cooler: 'cooler_arctic_lf2' }
];

const UPGRADE_CATALOG = [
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
    gpuSlots: ['gtx1060'], 
    psu: null,
    cooler: null,
    maxGpuSlots: 3,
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

function generateHash() {
    const chars = '0123456789abcdef';
    let hash = '0x';
    for (let i = 0; i < 16; i++) hash += chars[Math.floor(Math.random() * 16)];
    return hash;
}

// ============================================
// РАБОТА С СЕРВЕРОМ (API)
// ============================================
async function loadGameFromServer() {
    if (!TELEGRAM_ID) return;
    try {
        const res = await fetch(`${API_URL}/user/${TELEGRAM_ID}`);
        if (res.ok) {
            const data = await res.json();
            gameState.usd = data.usd;
            gameState.coins.BTC = data.coins_btc;
            gameState.totalEarned = data.total_earned;
            gameState.playTime = data.play_time;
            console.log('✅ Прогресс загружен с сервера');
        }
    } catch (e) { 
        console.warn('⚠️ Сервер недоступен, используется локальный старт:', e); 
    }
}

async function saveGameToServer() {
    if (!TELEGRAM_ID) return;
    try {
        await fetch(`${API_URL}/save`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                telegram_id: TELEGRAM_ID,
                usd: gameState.usd,
                coins_btc: gameState.coins.BTC,
                total_earned: gameState.totalEarned,
                play_time: gameState.playTime
            })
        });
    } catch (e) { console.error('Ошибка сохранения на сервер:', e); }
}

// ============================================
// РАСЧЁТЫ
// ============================================
function calculateHashrate() {
    let total = 0;
    gameState.gpuSlots.forEach(gpuId => {
        const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
        const gpu = allGpus.find(g => g.id === gpuId);
        if (gpu) total += gpu.hashrate;
    });
    if (gameState.psu) {
        const psu = PSU_CATALOG.find(p => p.id === gameState.psu);
        if (psu) total *= (1 + psu.efficiency / 100);
    }
    if (gameState.temperature >= 90) total *= 0.5;
    return total;
}

function calculateHeat() {
    let total = 0;
    gameState.gpuSlots.forEach(gpuId => {
        const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
        const gpu = allGpus.find(g => g.id === gpuId);
        if (gpu) total += gpu.heat;
    });
    if (gameState.cooler) {
        const cooler = COOLER_CATALOG.find(c => c.id === gameState.cooler);
        if (cooler) total -= cooler.cooling;
    }
    return Math.max(0, total);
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

function renderRigViewer() {
    const container = document.getElementById('rigComponents');
    const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
    let html = '';
    
    if (gameState.gpuSlots.length > 0) {
        const gpuNames = gameState.gpuSlots.map(id => {
            const gpu = allGpus.find(g => g.id === id);
            return gpu ? gpu.name : id;
        }).join(', ');
        html += `<div class="rig-component-row"><span class="label">🖥️ GPU:</span><span class="value">${gpuNames}</span></div>`;
    } else {
        html += `<div class="rig-component-row"><span class="label">🖥️ GPU:</span><span class="value empty">Не установлено</span></div>`;
    }
    
    if (gameState.psu) {
        const psu = PSU_CATALOG.find(p => p.id === gameState.psu);
        html += `<div class="rig-component-row"><span class="label">🔌 БП:</span><span class="value">${psu.brand} ${psu.name}</span></div>`;
    } else {
        html += `<div class="rig-component-row"><span class="label">🔌 БП:</span><span class="value empty">Базовый (встроенный)</span></div>`;
    }
    
    if (gameState.cooler) {
        const cooler = COOLER_CATALOG.find(c => c.id === gameState.cooler);
        html += `<div class="rig-component-row"><span class="label">❄️ Охлаждение:</span><span class="value">${cooler.brand} ${cooler.name}</span></div>`;
    } else {
        html += `<div class="rig-component-row"><span class="label">❄️ Охлаждение:</span><span class="value empty">Базовое (встроенное)</span></div>`;
    }
    container.innerHTML = html;
}

function renderGpuSlots() {
    const container = document.getElementById('gpuSlots');
    const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
    document.getElementById('gpuSlotCount').textContent = gameState.gpuSlots.length;
    document.getElementById('gpuSlotMax').textContent = gameState.maxGpuSlots;
    container.innerHTML = '';
    
    gameState.gpuSlots.forEach((gpuId, index) => {
        const gpu = allGpus.find(g => g.id === gpuId);
        if (!gpu) return;
        const slot = document.createElement('div');
        slot.className = 'gpu-slot working';
        if (gameState.temperature >= 90) slot.classList.add('overheating');
        slot.innerHTML = `
            <div class="gpu-slot-icon">${gpu.icon}</div>
            <div class="gpu-slot-info">
                <div class="gpu-slot-name">${gpu.name}</div>
                <div class="gpu-slot-hashrate">⚡ ${gpu.hashrate} MH/s · 🌡️ ${gpu.heat}°/с</div>
            </div>
            <div class="gpu-slot-controls">
                <button class="slot-btn remove" data-index="${index}">−</button>
            </div>
        `;
        container.appendChild(slot);
    });
    
    if (gameState.gpuSlots.length < gameState.maxGpuSlots) {
        const addSlot = document.createElement('div');
        addSlot.className = 'empty-slot';
        addSlot.innerHTML = `<div class="empty-slot-icon">➕</div><div class="empty-slot-text">Добавить видеокарту</div>`;
        addSlot.addEventListener('click', () => openSlotPicker('gpu'));
        container.appendChild(addSlot);
    }
    
    container.querySelectorAll('.slot-btn.remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            removeGpuSlot(parseInt(btn.dataset.index));
        });
    });
}

function renderShop() {
    const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
    
    const nvidiaShop = document.getElementById('nvidiaShop');
    nvidiaShop.innerHTML = '';
    NVIDIA_GPUS.forEach(gpu => {
        const owned = gameState.gpuSlots.filter(id => id === gpu.id).length;
        const canAfford = gameState.usd >= gpu.price;
        const item = document.createElement('div');
        item.className = 'shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${gpu.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-brand">${gpu.brand}</div>
                <div class="shop-item-name">${gpu.name}</div>
                <div class="shop-item-stats">
                    <span class="shop-item-stat hashrate">⚡ ${gpu.hashrate} MH/s</span>
                    <span class="shop-item-stat heat">🌡️ ${gpu.heat}°</span>
                    <span class="shop-item-stat power">🔌 ${gpu.power}W</span>
                </div>
                ${owned > 0 ? `<div class="shop-item-owned">Установлено: ${owned}</div>` : ''}
            </div>
            <button class="shop-item-buy" ${!canAfford ? 'disabled' : ''}>${formatMoney(gpu.price)}</button>
        `;
        item.querySelector('.shop-item-buy').addEventListener('click', (e) => buyGpu(gpu.id, e));
        nvidiaShop.appendChild(item);
    });
    
    const amdShop = document.getElementById('amdShop');
    amdShop.innerHTML = '';
    AMD_GPUS.forEach(gpu => {
        const owned = gameState.gpuSlots.filter(id => id === gpu.id).length;
        const canAfford = gameState.usd >= gpu.price;
        const item = document.createElement('div');
        item.className = 'shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${gpu.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-brand">${gpu.brand}</div>
                <div class="shop-item-name">${gpu.name}</div>
                <div class="shop-item-stats">
                    <span class="shop-item-stat hashrate">⚡ ${gpu.hashrate} MH/s</span>
                    <span class="shop-item-stat heat">🌡️ ${gpu.heat}°</span>
                    <span class="shop-item-stat power">🔌 ${gpu.power}W</span>
                </div>
                ${owned > 0 ? `<div class="shop-item-owned">Установлено: ${owned}</div>` : ''}
            </div>
            <button class="shop-item-buy" ${!canAfford ? 'disabled' : ''}>${formatMoney(gpu.price)}</button>
        `;
        item.querySelector('.shop-item-buy').addEventListener('click', (e) => buyGpu(gpu.id, e));
        amdShop.appendChild(item);
    });
    
    const psuShop = document.getElementById('psuShop');
    psuShop.innerHTML = '';
    PSU_CATALOG.forEach(psu => {
        const owned = gameState.psu === psu.id;
        const canAfford = gameState.usd >= psu.price;
        const item = document.createElement('div');
        item.className = 'shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${psu.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-brand">${psu.brand}</div>
                <div class="shop-item-name">${psu.name}</div>
                <div class="shop-item-stats">
                    <span class="shop-item-stat power">⚡ ${psu.power}W</span>
                    <span class="shop-item-stat hashrate">📈 +${psu.efficiency}%</span>
                </div>
                ${owned ? `<div class="shop-item-owned">✅ Установлен</div>` : ''}
            </div>
            <button class="shop-item-buy" ${!canAfford || owned ? 'disabled' : ''}>${formatMoney(psu.price)}</button>
        `;
        item.querySelector('.shop-item-buy').addEventListener('click', (e) => buyPsu(psu.id, e));
        psuShop.appendChild(item);
    });
    
    const coolerShop = document.getElementById('coolerShop');
    coolerShop.innerHTML = '';
    COOLER_CATALOG.forEach(cooler => {
        const owned = gameState.cooler === cooler.id;
        const canAfford = gameState.usd >= cooler.price;
        const item = document.createElement('div');
        item.className = 'shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${cooler.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-brand">${cooler.brand}</div>
                <div class="shop-item-name">${cooler.name}</div>
                <div class="shop-item-stats">
                    <span class="shop-item-stat">❄️ ${cooler.desc}</span>
                    <span class="shop-item-stat hashrate">📉 -${cooler.cooling}°</span>
                </div>
                ${owned ? `<div class="shop-item-owned">✅ Установлен</div>` : ''}
            </div>
            <button class="shop-item-buy" ${!canAfford || owned ? 'disabled' : ''}>${formatMoney(cooler.price)}</button>
        `;
        item.querySelector('.shop-item-buy').addEventListener('click', (e) => buyCooler(cooler.id, e));
        coolerShop.appendChild(item);
    });
    
    const rigShop = document.getElementById('rigShop');
    rigShop.innerHTML = '';
    RIG_CATALOG.forEach(rig => {
        const canAfford = gameState.usd >= rig.price;
        const item = document.createElement('div');
        item.className = 'shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${rig.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-brand">${rig.brand}</div>
                <div class="shop-item-name">${rig.name}</div>
                <div class="shop-item-stats"><span class="shop-item-stat">📦 ${rig.desc}</span></div>
            </div>
            <button class="shop-item-buy" ${!canAfford ? 'disabled' : ''}>${formatMoney(rig.price)}</button>
        `;
        item.querySelector('.shop-item-buy').addEventListener('click', (e) => buyRig(rig.id, e));
        rigShop.appendChild(item);
    });
    
    const upgradeShop = document.getElementById('upgradeShop');
    upgradeShop.innerHTML = '';
    UPGRADE_CATALOG.forEach(upgrade => {
        const canAfford = gameState.usd >= upgrade.price;
        const item = document.createElement('div');
        item.className = 'shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${upgrade.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-name">${upgrade.name}</div>
                <div class="shop-item-stats"><span class="shop-item-stat">🔧 ${upgrade.desc}</span></div>
            </div>
            <button class="shop-item-buy" ${!canAfford ? 'disabled' : ''}>${formatMoney(upgrade.price)}</button>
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
    document.getElementById('statGpuCount').textContent = gameState.gpuSlots.length;
}

function updateMiningAnimation() {
    if (!gameState.settings.animations) return;
    const stream = document.getElementById('hashStream');
    const hashrate = calculateHashrate();
    if (hashrate <= 0) {
        stream.innerHTML = '<div style="color: var(--text-muted); text-align: center;">Нет видеокарт — майнинг не активен</div>';
        return;
    }
    for (let i = 0; i < 2; i++) {
        const hash = document.createElement('div');
        hash.textContent = generateHash();
        hash.style.opacity = '0.6';
        stream.appendChild(hash);
    }
    while (stream.children.length > 8) stream.removeChild(stream.firstChild);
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
    renderRigViewer();
}

function handleCoolClick() {
    initAudio();
    haptic('light');
    soundCool();
    gameState.temperature = Math.max(35, gameState.temperature - 30);
    updateHeader();
    renderGpuSlots();
    renderRigViewer();
}

function removeGpuSlot(index) {
    initAudio();
    haptic('medium');
    soundClick();
    gameState.gpuSlots.splice(index, 1);
    saveGameToServer();
    updateHeader();
    renderGpuSlots();
    renderRigViewer();
    renderShop();
}

function openSlotPicker(type) {
    initAudio();
    soundClick();
    const modal = document.getElementById('slotPickerModal');
    const list = document.getElementById('slotPickerList');
    const title = document.getElementById('slotPickerTitle');
    list.innerHTML = '';
    
    if (type === 'gpu') {
        title.textContent = 'Выбери видеокарту';
        const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
        allGpus.forEach(gpu => {
            const canAfford = gameState.usd >= gpu.price;
            const item = document.createElement('button');
            item.className = 'picker-item' + (canAfford ? ' affordable' : '');
            item.innerHTML = `
                <div class="picker-item-icon">${gpu.icon}</div>
                <div class="picker-item-info">
                    <div class="picker-item-brand">${gpu.brand}</div>
                    <div class="picker-item-name">${gpu.name}</div>
                    <div class="picker-item-stats">⚡ ${gpu.hashrate} MH/s · 🌡️ ${gpu.heat}° · 🔌 ${gpu.power}W</div>
                </div>
                <div class="picker-item-price ${canAfford ? '' : 'expensive'}">${formatMoney(gpu.price)}</div>
            `;
            item.addEventListener('click', () => {
                if (canAfford) {
                    buyGpu(gpu.id);
                    closeSlotPicker();
                } else {
                    haptic('error');
                    soundError();
                }
            });
            list.appendChild(item);
        });
    }
    modal.classList.add('active');
}

function closeSlotPicker() {
    document.getElementById('slotPickerModal').classList.remove('active');
}

function buyGpu(gpuId, e) {
    initAudio();
    const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
    const gpu = allGpus.find(g => g.id === gpuId);
    if (!gpu) return;
    if (gameState.usd < gpu.price) {
        haptic('error'); soundError();
        if (e) showFloatingNumber(e.target.getBoundingClientRect().left, e.target.getBoundingClientRect().top, 'Не хватает $!', true);
        return;
    }
    if (gameState.gpuSlots.length >= gameState.maxGpuSlots) {
        haptic('error'); soundError();
        alert('Нет свободных слотов! Купи расширение или удали старую карту.');
        return;
    }
    gameState.usd -= gpu.price;
    gameState.gpuSlots.push(gpuId);
    haptic('success'); soundBuy();
    if (e) showFloatingNumber(e.target.getBoundingClientRect().left, e.target.getBoundingClientRect().top, '-' + formatMoney(gpu.price), true);
    saveGameToServer();
    updateHeader(); renderGpuSlots(); renderRigViewer(); renderShop();
}

function buyPsu(psuId, e) {
    initAudio();
    const psu = PSU_CATALOG.find(p => p.id === psuId);
    if (!psu || gameState.psu === psuId) return;
    if (gameState.usd < psu.price) { haptic('error'); soundError(); return; }
    gameState.usd -= psu.price;
    gameState.psu = psuId;
    haptic('success'); soundBuy();
    if (e) showFloatingNumber(e.target.getBoundingClientRect().left, e.target.getBoundingClientRect().top, '-' + formatMoney(psu.price), true);
    saveGameToServer(); updateHeader(); renderRigViewer(); renderShop();
}

function buyCooler(coolerId, e) {
    initAudio();
    const cooler = COOLER_CATALOG.find(c => c.id === coolerId);
    if (!cooler || gameState.cooler === coolerId) return;
    if (gameState.usd < cooler.price) { haptic('error'); soundError(); return; }
    gameState.usd -= cooler.price;
    gameState.cooler = coolerId;
    haptic('success'); soundBuy();
    if (e) showFloatingNumber(e.target.getBoundingClientRect().left, e.target.getBoundingClientRect().top, '-' + formatMoney(cooler.price), true);
    saveGameToServer(); updateHeader(); renderRigViewer(); renderShop();
}

function buyRig(rigId, e) {
    initAudio();
    const rig = RIG_CATALOG.find(r => r.id === rigId);
    if (!rig) return;
    if (gameState.usd < rig.price) { haptic('error'); soundError(); return; }
    if (gameState.maxGpuSlots < rig.gpus.length) {
        haptic('error'); soundError();
        alert(`Нужно ${rig.gpus.length} слотов! У тебя только ${gameState.maxGpuSlots}.`);
        return;
    }
    gameState.usd -= rig.price;
    gameState.gpuSlots = [...rig.gpus];
    gameState.psu = rig.psu;
    gameState.cooler = rig.cooler;
    haptic('success'); soundSuccess();
    if (e) showFloatingNumber(e.target.getBoundingClientRect().left, e.target.getBoundingClientRect().top, '-' + formatMoney(rig.price), true);
    saveGameToServer(); updateHeader(); renderGpuSlots(); renderRigViewer(); renderShop();
}

function buyUpgrade(upgradeId, e) {
    initAudio();
    const upgrade = UPGRADE_CATALOG.find(u => u.id === upgradeId);
    if (!upgrade) return;
    if (gameState.usd < upgrade.price) { haptic('error'); soundError(); return; }
    gameState.usd -= upgrade.price;
    if (upgrade.effect === 'add_slot') gameState.maxGpuSlots += upgrade.value;
    haptic('success'); soundBuy();
    if (e) showFloatingNumber(e.target.getBoundingClientRect().left, e.target.getBoundingClientRect().top, '-' + formatMoney(upgrade.price), true);
    saveGameToServer(); updateHeader(); renderGpuSlots(); renderShop();
}

function switchCoin(coinKey) {
    initAudio(); haptic('light'); soundClick();
    gameState.currentCoin = coinKey;
    renderExchange(); updateHeader();
}

function sellAll() {
    initAudio();
    const coinAmount = gameState.coins[gameState.currentCoin];
    if (coinAmount <= 0) { haptic('error'); soundError(); return; }
    const price = gameState.coinPrices[gameState.currentCoin];
    const earned = coinAmount * price;
    gameState.usd += earned;
    gameState.totalEarned += earned;
    gameState.coins[gameState.currentCoin] = 0;
    haptic('success'); soundSuccess();
    saveGameToServer(); updateHeader(); renderExchange();
}

function updateCoinPrices() {
    Object.keys(COIN_CATALOG).forEach(coinKey => {
        const coin = COIN_CATALOG[coinKey];
        const currentPrice = gameState.coinPrices[coinKey];
        const change = (Math.random() - 0.5) * 2 * coin.volatility;
        gameState.coinPrices[coinKey] = Math.max(coin.basePrice * 0.5, currentPrice * (1 + change));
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
    if (hashrate > 0) gameState.coins[gameState.currentCoin] += hashrate * delta;
    
    const heat = calculateHeat();
    gameState.temperature += heat * delta * 0.1;
    gameState.temperature -= 0.5 * delta;
    gameState.temperature = Math.max(35, Math.min(100, gameState.temperature));
    
    gameState.playTime += delta;
    updateHeader();
    updateMiningAnimation();
}

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================
async function init() {
    // 1. Загружаем данные с сервера
    await loadGameFromServer();
    
    // 2. Инициализируем историю цен
    Object.keys(COIN_CATALOG).forEach(coinKey => {
        if (!gameState.priceHistory[coinKey] || gameState.priceHistory[coinKey].length === 0) {
            gameState.priceHistory[coinKey] = [gameState.coinPrices[coinKey]];
        }
    });
    
    if (!gameState.settings.animations) document.body.classList.add('no-animations');
    
    updateHeader();
    renderGpuSlots();
    renderRigViewer();
    
    // Привязка кнопок
    document.getElementById('mineBtn').addEventListener('click', handleMineClick);
    document.getElementById('coolBtn').addEventListener('click', handleCoolClick);
    document.getElementById('sellBtn').addEventListener('click', sellAll);
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            initAudio(); haptic('light'); soundClick();
            document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
            document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
            document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
            btn.classList.add('active');
            
            const tab = btn.dataset.tab;
            if (tab === 'farm') { renderGpuSlots(); renderRigViewer(); }
            else if (tab === 'shop') renderShop();
            else if (tab === 'exchange') renderExchange();
            else if (tab === 'settings') renderSettings();
        });
    });
    
    // Настройки
    document.getElementById('toggleAnimations').addEventListener('change', (e) => {
        gameState.settings.animations = e.target.checked;
        document.body.classList.toggle('no-animations', !e.target.checked);
        haptic('light'); soundClick(); saveGameToServer();
    });
    document.getElementById('toggleVibration').addEventListener('change', (e) => {
        gameState.settings.vibration = e.target.checked;
        haptic('light'); soundClick(); saveGameToServer();
    });
    document.getElementById('toggleSound').addEventListener('change', (e) => {
        gameState.settings.sound = e.target.checked;
        if (e.target.checked) { initAudio(); soundClick(); }
        haptic('light'); saveGameToServer();
    });
    
    // Модалки
    document.getElementById('slotPickerCancel').addEventListener('click', () => { closeSlotPicker(); haptic('light'); soundClick(); });
    document.getElementById('resetBtn').addEventListener('click', () => {
        document.getElementById('resetModal').classList.add('active');
        haptic('medium'); soundClick();
    });
    document.getElementById('resetCancelBtn').addEventListener('click', () => {
        document.getElementById('resetModal').classList.remove('active');
        haptic('light'); soundClick();
    });
    document.getElementById('resetConfirmBtn').addEventListener('click', () => {
        haptic('success'); soundSuccess(); resetGame();
    });
    document.getElementById('offlineClaimBtn').addEventListener('click', () => {
        document.getElementById('offlineModal').classList.remove('active');
        haptic('success'); soundSuccess(); updateHeader();
    });
    
    // Таймеры
    setInterval(gameTick, 1000);
    setInterval(updateCoinPrices, 10000);
    setInterval(saveGameToServer, 5000); // Сохранение на сервер каждые 5 сек
    window.addEventListener('beforeunload', saveGameToServer);
    
    console.log('🚀 Майнинг Ферма v2 Online запущена!');
}

init();