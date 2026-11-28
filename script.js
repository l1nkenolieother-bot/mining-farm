/* ============================================
   TELEGRAM MINI APP: МАЙНИНГ ФЕРМА (BALANCED LOCAL)
   ============================================ */

const tg = window.Telegram.WebApp;
tg.expand();
tg.ready();

// === ЗВУКИ И МУЗЫКА (Исправленный автозапуск) ===
let audioCtx = null;
let bgMusic = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    
    // Создаем музыку только при первом взаимодействии пользователя
    if (!bgMusic) {
        bgMusic = new Audio('https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c91e3327.mp3?filename=cyberpunk-city-114778.mp3');
        bgMusic.loop = true;
        bgMusic.volume = 0.15;
    }
    
    // Пытаемся запустить, если стоит на паузе
    if (bgMusic.paused) {
        bgMusic.play().catch(e => console.log('Музыка заблокирована браузером:', e));
    }
}

function playTone(freq, dur, type='sine', vol=0.3) {
    if (!gameState.settings.sound || !audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
}

function soundClick() { playTone(800, 0.05, 'square', 0.15); }
function soundCoin() { playTone(1200, 0.1, 'sine', 0.2); setTimeout(() => playTone(1600, 0.15, 'sine', 0.2), 50); }
function soundBuy() { playTone(523, 0.1, 'sine', 0.2); setTimeout(() => playTone(659, 0.1, 'sine', 0.2), 80); setTimeout(() => playTone(784, 0.2, 'sine', 0.2), 160); }
function soundError() { playTone(200, 0.2, 'sawtooth', 0.2); setTimeout(() => playTone(150, 0.3, 'sawtooth', 0.2), 100); }
function soundSuccess() { playTone(523, 0.1, 'sine', 0.2); setTimeout(() => playTone(659, 0.1, 'sine', 0.2), 100); setTimeout(() => playTone(784, 0.1, 'sine', 0.2), 200); setTimeout(() => playTone(1047, 0.25, 'sine', 0.25), 300); }
function soundMine() { playTone(150, 0.15, 'square', 0.25); playTone(80, 0.2, 'sawtooth', 0.15); }
function soundCool() {
    if (!audioCtx || !gameState.settings.sound) return;
    const osc = audioCtx.createOscillator(); const gain = audioCtx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(1000, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, audioCtx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
    osc.connect(gain); gain.connect(audioCtx.destination); osc.start(); osc.stop(audioCtx.currentTime + 0.3);
}

// === КАТАЛОГИ (НОРМАЛЬНЫЙ БАЛАНС) ===
const NVIDIA_GPUS = [
    { id: 'gtx1060', name: 'GTX 1060 6GB', brand: 'NVIDIA', icon: '🟢', price: 150, hashrate: 0.2, heat: 2, power: 120 },
    { id: 'rtx3060', name: 'RTX 3060 12GB', brand: 'NVIDIA', icon: '🟢', price: 1200, hashrate: 1.0, heat: 4, power: 170 },
    { id: 'rtx4070', name: 'RTX 4070', brand: 'NVIDIA', icon: '🟢', price: 7500, hashrate: 5.0, heat: 8, power: 200 },
    { id: 'rtx4090', name: 'RTX 4090', brand: 'NVIDIA', icon: '🟢', price: 50000, hashrate: 30, heat: 20, power: 450 },
    { id: 'h100', name: 'NVIDIA H100', brand: 'NVIDIA', icon: '🟡', price: 400000, hashrate: 200, heat: 50, power: 700 }
];

const AMD_GPUS = [
    { id: 'rx580', name: 'RX 580 8GB', brand: 'AMD', icon: '🔴', price: 120, hashrate: 0.15, heat: 3, power: 185 },
    { id: 'rx7900xtx', name: 'RX 7900 XTX', brand: 'AMD', icon: '🔴', price: 40000, hashrate: 25, heat: 18, power: 355 }
];

const PSU_CATALOG = [
    { id: 'psu_650', name: '650W Bronze', brand: 'DeepCool', icon: '🔌', price: 100, power: 650, efficiency: 3, desc: 'Базовый' },
    { id: 'psu_850', name: '850W Gold', brand: 'Corsair', icon: '🔌', price: 250, power: 850, efficiency: 6, desc: 'Средний' },
    { id: 'psu_1200', name: '1200W Platinum', brand: 'Seasonic', icon: '🔌', price: 800, power: 1200, efficiency: 10, desc: 'Мощный' },
    { id: 'psu_1600', name: '1600W Titanium', brand: 'be quiet!', icon: '🔌', price: 2000, power: 1600, efficiency: 15, desc: 'Эндгейм' }
];

const COOLER_CATALOG = [
    { id: 'cooler_air', name: 'Башня Air', brand: 'Arctic', icon: '❄️', price: 60, cooling: 12, desc: 'Воздух' },
    { id: 'cooler_aio240', name: 'AIO 240mm', brand: 'NZXT', icon: '💧', price: 250, cooling: 30, desc: 'Вода 240' },
    { id: 'cooler_aio360', name: 'AIO 360mm', brand: 'Corsair', icon: '💧', price: 500, cooling: 50, desc: 'Вода 360' }
];

const UPGRADE_CATALOG = [
    { id: 'slot_exp', name: '+1 Слот', icon: '🔌', price: 15000, effect: 'add_slot', value: 1, desc: 'Расширение фермы' }
];

const COIN_CATALOG = {
    BTC: { name: 'Bitcoin', symbol: '₿', basePrice: 65000, volatility: 0.02 },
    ETH: { name: 'Ethereum', symbol: 'Ξ', basePrice: 3500, volatility: 0.03 },
    TON: { name: 'Toncoin', symbol: '💎', basePrice: 5.5, volatility: 0.05 },
    DOGE: { name: 'Dogecoin', symbol: '🐕', basePrice: 0.15, volatility: 0.08 }
};

// === СОСТОЯНИЕ ИГРЫ ===
let gameState = {
    usd: 100, coins: { BTC: 0, ETH: 0, TON: 0, DOGE: 0 }, currentCoin: 'BTC',
    gpuSlots: ['gtx1060'], psu: null, cooler: null, maxGpuSlots: 3,
    temperature: 35, totalEarned: 0, totalClicks: 0, playTime: 0,
    coinPrices: { BTC: 65000, ETH: 3500, TON: 5.5, DOGE: 0.15 },
    priceHistory: { BTC: [], ETH: [], TON: [], DOGE: [] },
    settings: { animations: true, vibration: true, sound: true }
};

// === ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ===
function formatMoney(a) { return '$' + a.toFixed(2); }
function formatCoin(a) { return a.toFixed(8); }
function formatHashrate(mh) { return mh >= 1000 ? (mh / 1000).toFixed(2) + ' GH/s' : mh.toFixed(2) + ' MH/s'; }
function formatTime(s) { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return `${h}ч ${m}м`; }

function haptic(type = 'light') {
    if (gameState.settings.vibration && tg.HapticFeedback) {
        if (type === 'light') tg.HapticFeedback.impactOccurred('light');
        else if (type === 'medium') tg.HapticFeedback.impactOccurred('medium');
        else if (type === 'success') tg.HapticFeedback.notificationOccurred('success');
        else if (type === 'error') tg.HapticFeedback.notificationOccurred('error');
    }
}

function showFloatingNumber(x, y, text, isNeg = false) {
    const c = document.getElementById('floatingNumbers');
    const el = document.createElement('div');
    el.className = 'floating-number' + (isNeg ? ' minus' : '');
    el.textContent = text; el.style.left = x + 'px'; el.style.top = y + 'px';
    c.appendChild(el); setTimeout(() => el.remove(), 1500);
}

function generateHash() { let h = '0x'; for(let i=0;i<16;i++) h += '0123456789abcdef'[Math.floor(Math.random()*16)]; return h; }

// === СОХРАНЕНИЕ (LOCALSTORAGE) ===
function saveGame() { localStorage.setItem('miningFarmBalanced', JSON.stringify(gameState)); }
function loadGame() {
    const s = localStorage.getItem('miningFarmBalanced');
    if (s) { try { const p = JSON.parse(s); gameState = { ...gameState, ...p }; return true; } catch(e){} }
    return false;
}
function resetGame() { localStorage.removeItem('miningFarmBalanced'); location.reload(); }

// === РАСЧЁТЫ (НОРМАЛЬНАЯ ЛОГИКА) ===
function calculateHashrate() {
    let base = 0;
    const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
    gameState.gpuSlots.forEach(id => { const g = allGpus.find(x=>x.id===id); if(g) base += g.hashrate; });
    
    // Проверка БП
    const totalPower = gameState.gpuSlots.reduce((s,id) => { const g=allGpus.find(x=>x.id===id); return s+(g?.power||0); }, 0);
    const psu = PSU_CATALOG.find(p=>p.id===gameState.psu);
    
    if (totalPower > 0) {
        if (psu && psu.power >= totalPower) base *= (1 + psu.efficiency/100);
        else base *= 0.7; // Штраф за слабый/отсутствующий БП
    }

    // Перегрев
    if (gameState.temperature > 95) return 0; // Полная остановка
    if (gameState.temperature > 80) base *= 0.5; // Троттлинг

    return base;
}

function calculateHeat() {
    let total = 0;
    const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
    gameState.gpuSlots.forEach(id => { const g=allGpus.find(x=>x.id===id); if(g) total += g.heat; });
    if (gameState.cooler) { const c=COOLER_CATALOG.find(x=>x.id===gameState.cooler); if(c) total -= c.cooling; }
    return Math.max(0, total);
}

// === РЕНДЕРИНГ ===
function updateHeader() {
    document.getElementById('usdBalance').textContent = formatMoney(gameState.usd);
    document.getElementById('coinSymbol').textContent = gameState.currentCoin;
    document.getElementById('coinBalance').textContent = formatCoin(gameState.coins[gameState.currentCoin]);
    document.getElementById('hashrate').textContent = formatHashrate(calculateHashrate());
    
    const tEl = document.getElementById('tempValue');
    tEl.textContent = Math.floor(gameState.temperature) + '°C';
    tEl.className = 'stat-value temp-value';
    if (gameState.temperature >= 90) tEl.classList.add('hot');
    else if (gameState.temperature >= 70) tEl.classList.add('warning');
    
    const tb = document.getElementById('tempBarFill');
    const pct = ((gameState.temperature - 35) / 65) * 100;
    tb.style.width = Math.max(0, Math.min(100, pct)) + '%';
    tb.className = 'temp-bar-fill';
    if (gameState.temperature >= 90) tb.classList.add('danger');
    else if (gameState.temperature >= 70) tb.classList.add('warning');
}

function renderRigViewer() {
    const c = document.getElementById('rigComponents');
    const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
    let html = '';
    if (gameState.gpuSlots.length > 0) {
        const names = gameState.gpuSlots.map(id => { const g=allGpus.find(x=>x.id===id); return g?g.name:id; }).join(', ');
        html += `<div class="rig-component-row"><span class="label">🖥️ GPU:</span><span class="value">${names}</span></div>`;
    } else html += `<div class="rig-component-row"><span class="label">🖥️ GPU:</span><span class="value empty">Нет карт</span></div>`;
    
    if (gameState.psu) { const p=PSU_CATALOG.find(x=>x.id===gameState.psu); html+=`<div class="rig-component-row"><span class="label">🔌 БП:</span><span class="value">${p.brand} ${p.name}</span></div>`; }
    else html += `<div class="rig-component-row"><span class="label">🔌 БП:</span><span class="value empty">Отсутствует</span></div>`;
    
    if (gameState.cooler) { const cl=COOLER_CATALOG.find(x=>x.id===gameState.cooler); html+=`<div class="rig-component-row"><span class="label">❄️ Кулер:</span><span class="value">${cl.brand} ${cl.name}</span></div>`; }
    else html += `<div class="rig-component-row"><span class="label">❄️ Кулер:</span><span class="value empty">Отсутствует</span></div>`;
    c.innerHTML = html;
}

function renderGpuSlots() {
    const c = document.getElementById('gpuSlots');
    const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
    document.getElementById('gpuSlotCount').textContent = gameState.gpuSlots.length;
    document.getElementById('gpuSlotMax').textContent = gameState.maxGpuSlots;
    c.innerHTML = '';
    
    gameState.gpuSlots.forEach((id, idx) => {
        const g = allGpus.find(x=>x.id===id); if(!g) return;
        const slot = document.createElement('div');
        slot.className = 'gpu-slot working';
        if (gameState.temperature >= 90) slot.classList.add('overheating');
        slot.innerHTML = `
            <div class="gpu-slot-icon">${g.icon}</div>
            <div class="gpu-slot-info">
                <div class="gpu-slot-name">${g.name}</div>
                <div class="gpu-slot-hashrate">⚡ ${g.hashrate} MH/s · 🌡️ ${g.heat}°</div>
            </div>
            <div class="gpu-slot-controls"><button class="slot-btn remove" data-idx="${idx}">−</button></div>
        `;
        c.appendChild(slot);
    });
    
    if (gameState.gpuSlots.length < gameState.maxGpuSlots) {
        const add = document.createElement('div');
        add.className = 'empty-slot';
        add.innerHTML = `<div class="empty-slot-icon">➕</div><div class="empty-slot-text">Добавить карту</div>`;
        add.onclick = () => openSlotPicker('gpu');
        c.appendChild(add);
    }
    
    c.querySelectorAll('.slot-btn.remove').forEach(b => b.onclick = (e) => { e.stopPropagation(); removeGpuSlot(parseInt(b.dataset.idx)); });
}

function renderShop() {
    const allGpus = [...NVIDIA_GPUS, ...AMD_GPUS];
    
    // NVIDIA
    const nS = document.getElementById('nvidiaShop'); nS.innerHTML = '';
    NVIDIA_GPUS.forEach(g => {
        const owned = gameState.gpuSlots.filter(x=>x===g.id).length;
        const can = gameState.usd >= g.price;
        const item = document.createElement('div'); item.className='shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${g.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-brand">${g.brand}</div><div class="shop-item-name">${g.name}</div>
                <div class="shop-item-stats"><span class="shop-item-stat hashrate">⚡ ${g.hashrate} MH/s</span><span class="shop-item-stat heat">🌡️ ${g.heat}°</span><span class="shop-item-stat power">🔌 ${g.power}W</span></div>
                ${owned>0?`<div class="shop-item-owned">Установлено: ${owned}</div>`:''}
            </div>
            <button class="shop-item-buy" ${!can?'disabled':''}>${formatMoney(g.price)}</button>
        `;
        item.querySelector('.shop-item-buy').onclick = (e) => buyGpu(g.id, e);
        nS.appendChild(item);
    });

    // AMD
    const aS = document.getElementById('amdShop'); aS.innerHTML = '';
    AMD_GPUS.forEach(g => {
        const owned = gameState.gpuSlots.filter(x=>x===g.id).length;
        const can = gameState.usd >= g.price;
        const item = document.createElement('div'); item.className='shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${g.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-brand">${g.brand}</div><div class="shop-item-name">${g.name}</div>
                <div class="shop-item-stats"><span class="shop-item-stat hashrate">⚡ ${g.hashrate} MH/s</span><span class="shop-item-stat heat">🌡️ ${g.heat}°</span><span class="shop-item-stat power">🔌 ${g.power}W</span></div>
                ${owned>0?`<div class="shop-item-owned">Установлено: ${owned}</div>`:''}
            </div>
            <button class="shop-item-buy" ${!can?'disabled':''}>${formatMoney(g.price)}</button>
        `;
        item.querySelector('.shop-item-buy').onclick = (e) => buyGpu(g.id, e);
        aS.appendChild(item);
    });

    // PSU
    const pS = document.getElementById('psuShop'); pS.innerHTML = '';
    PSU_CATALOG.forEach(p => {
        const owned = gameState.psu === p.id;
        const can = gameState.usd >= p.price;
        const item = document.createElement('div'); item.className='shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${p.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-brand">${p.brand}</div><div class="shop-item-name">${p.name}</div>
                <div class="shop-item-stats"><span class="shop-item-stat power">⚡ ${p.power}W</span><span class="shop-item-stat hashrate">📈 +${p.efficiency}%</span></div>
                ${owned?`<div class="shop-item-owned">✅ Установлен</div>`:''}
            </div>
            <button class="shop-item-buy" ${!can||owned?'disabled':''}>${formatMoney(p.price)}</button>
        `;
        item.querySelector('.shop-item-buy').onclick = (e) => buyPsu(p.id, e);
        pS.appendChild(item);
    });

    // Coolers
    const cS = document.getElementById('coolerShop'); cS.innerHTML = '';
    COOLER_CATALOG.forEach(cl => {
        const owned = gameState.cooler === cl.id;
        const can = gameState.usd >= cl.price;
        const item = document.createElement('div'); item.className='shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${cl.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-brand">${cl.brand}</div><div class="shop-item-name">${cl.name}</div>
                <div class="shop-item-stats"><span class="shop-item-stat">❄️ ${cl.desc}</span><span class="shop-item-stat hashrate">📉 -${cl.cooling}°</span></div>
                ${owned?`<div class="shop-item-owned">✅ Установлен</div>`:''}
            </div>
            <button class="shop-item-buy" ${!can||owned?'disabled':''}>${formatMoney(cl.price)}</button>
        `;
        item.querySelector('.shop-item-buy').onclick = (e) => buyCooler(cl.id, e);
        cS.appendChild(item);
    });

    // Upgrades
    const uS = document.getElementById('upgradeShop'); uS.innerHTML = '';
    UPGRADE_CATALOG.forEach(u => {
        const can = gameState.usd >= u.price;
        const item = document.createElement('div'); item.className='shop-item';
        item.innerHTML = `
            <div class="shop-item-icon">${u.icon}</div>
            <div class="shop-item-info">
                <div class="shop-item-name">${u.name}</div>
                <div class="shop-item-stats"><span class="shop-item-stat">🔧 ${u.desc}</span></div>
            </div>
            <button class="shop-item-buy" ${!can?'disabled':''}>${formatMoney(u.price)}</button>
        `;
        item.querySelector('.shop-item-buy').onclick = (e) => buyUpgrade(u.id, e);
        uS.appendChild(item);
    });
}

function renderExchange() {
    const sel = document.getElementById('coinSelector'); sel.innerHTML = '';
    Object.keys(COIN_CATALOG).forEach(k => {
        const cn = COIN_CATALOG[k];
        const btn = document.createElement('button');
        btn.className = 'coin-btn' + (gameState.currentCoin===k?' active':'');
        btn.innerHTML = `<div class="coin-btn-symbol">${cn.symbol}</div><div class="coin-btn-name">${k}</div>`;
        btn.onclick = () => switchCoin(k);
        sel.appendChild(btn);
    });
    
    const cp = gameState.coinPrices[gameState.currentCoin];
    const hist = gameState.priceHistory[gameState.currentCoin];
    const prev = hist.length>1 ? hist[hist.length-2] : cp;
    const ch = ((cp-prev)/prev)*100;
    
    document.getElementById('exchangeCoinName').textContent = COIN_CATALOG[gameState.currentCoin].name;
    document.getElementById('exchangeRate').textContent = formatMoney(cp);
    const chEl = document.getElementById('exchangeChange');
    chEl.textContent = (ch>=0?'+':'')+ch.toFixed(2)+'%';
    chEl.className = 'exchange-change ' + (ch>=0?'positive':'negative');
    document.getElementById('minedAmount').textContent = formatCoin(gameState.coins[gameState.currentCoin]);
    document.getElementById('minedValue').textContent = formatMoney(gameState.coins[gameState.currentCoin]*cp);
    drawPriceChart();
}

function drawPriceChart() {
    const cv = document.getElementById('priceChart'); const ctx = cv.getContext('2d');
    const hist = gameState.priceHistory[gameState.currentCoin];
    const r = cv.getBoundingClientRect(); cv.width=r.width*2; cv.height=r.height*2; ctx.scale(2,2);
    const w=r.width, h=r.height; ctx.clearRect(0,0,w,h);
    if(hist.length<2) return;
    const mn=Math.min(...hist), mx=Math.max(...hist), rng=mx-mn||1;
    ctx.beginPath(); ctx.strokeStyle='#00ff88'; ctx.lineWidth=2; ctx.lineJoin='round';
    hist.forEach((p,i) => { const x=(i/(hist.length-1))*w; const y=h-((p-mn)/rng)*(h-20)-10; if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y); });
    ctx.stroke(); ctx.lineTo(w,h); ctx.lineTo(0,h); ctx.closePath();
    const gr=ctx.createLinearGradient(0,0,0,h); gr.addColorStop(0,'rgba(0,255,136,0.3)'); gr.addColorStop(1,'rgba(0,255,136,0)');
    ctx.fillStyle=gr; ctx.fill();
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
    if(!gameState.settings.animations) return;
    const s = document.getElementById('hashStream');
    const hr = calculateHashrate();
    if(hr<=0) { s.innerHTML='<div style="color:var(--text-muted);text-align:center;">Нет видеокарт — майнинг не активен</div>'; return; }
    for(let i=0;i<2;i++) { const d=document.createElement('div'); d.textContent=generateHash(); d.style.opacity='0.6'; s.appendChild(d); }
    while(s.children.length>8) s.removeChild(s.firstChild);
}

// === ДЕЙСТВИЯ ===
function handleMineClick(e) {
    initAudio(); haptic('medium'); soundMine(); gameState.totalClicks++;
    const hr = calculateHashrate(); const bonus = hr * 0.05; // 5% ЗА КЛИК (нормально)
    if(bonus>0) {
        gameState.coins[gameState.currentCoin] += bonus;
        const r=e.target.getBoundingClientRect();
        showFloatingNumber(r.left+r.width/2, r.top, '+'+formatCoin(bonus)+' '+gameState.currentCoin);
    }
    gameState.temperature = Math.min(100, gameState.temperature + 1.5);
    updateHeader(); renderRigViewer();
}

function handleCoolClick() {
    initAudio(); haptic('light'); soundCool();
    gameState.temperature = Math.max(35, gameState.temperature - 25);
    updateHeader(); renderGpuSlots(); renderRigViewer();
}

function removeGpuSlot(idx) {
    initAudio(); haptic('medium'); soundClick();
    gameState.gpuSlots.splice(idx, 1);
    saveGame(); updateHeader(); renderGpuSlots(); renderRigViewer(); renderShop();
}

function openSlotPicker(type) {
    initAudio(); soundClick();
    const m=document.getElementById('slotPickerModal'), l=document.getElementById('slotPickerList'), t=document.getElementById('slotPickerTitle');
    l.innerHTML='';
    if(type==='gpu') {
        t.textContent='Выбери видеокарту';
        [...NVIDIA_GPUS,...AMD_GPUS].forEach(g => {
            const can=gameState.usd>=g.price;
            const it=document.createElement('button');
            it.className='picker-item'+(can?' affordable':'');
            it.innerHTML=`
                <div class="picker-item-icon">${g.icon}</div>
                <div class="picker-item-info">
                    <div class="picker-item-brand">${g.brand}</div><div class="picker-item-name">${g.name}</div>
                    <div class="picker-item-stats">⚡ ${g.hashrate} MH/s · 🌡️ ${g.heat}° · 🔌 ${g.power}W</div>
                </div>
                <div class="picker-item-price ${can?'':'expensive'}">${formatMoney(g.price)}</div>
            `;
            it.onclick = () => { if(can){buyGpu(g.id);closeSlotPicker();} else {haptic('error');soundError();} };
            l.appendChild(it);
        });
    }
    m.classList.add('active');
}
function closeSlotPicker() { document.getElementById('slotPickerModal').classList.remove('active'); }

function buyGpu(id, e) {
    initAudio();
    const g=[...NVIDIA_GPUS,...AMD_GPUS].find(x=>x.id===id); if(!g) return;
    if(gameState.usd<g.price) { haptic('error');soundError(); if(e)showFloatingNumber(e.target.getBoundingClientRect().left,e.target.getBoundingClientRect().top,'Не хватает $!',true); return; }
    if(gameState.gpuSlots.length>=gameState.maxGpuSlots) { haptic('error');soundError(); alert('Нет слотов! Купи расширение.'); return; }
    gameState.usd-=g.price; gameState.gpuSlots.push(id);
    haptic('success');soundBuy();
    if(e) showFloatingNumber(e.target.getBoundingClientRect().left,e.target.getBoundingClientRect().top,'-'+formatMoney(g.price),true);
    saveGame(); updateHeader(); renderGpuSlots(); renderRigViewer(); renderShop();
}

function buyPsu(id, e) {
    initAudio();
    const p=PSU_CATALOG.find(x=>x.id===id); if(!p||gameState.psu===id) return;
    if(gameState.usd<p.price) { haptic('error');soundError(); return; }
    gameState.usd-=p.price; gameState.psu=id;
    haptic('success');soundBuy();
    if(e) showFloatingNumber(e.target.getBoundingClientRect().left,e.target.getBoundingClientRect().top,'-'+formatMoney(p.price),true);
    saveGame(); updateHeader(); renderRigViewer(); renderShop();
}

function buyCooler(id, e) {
    initAudio();
    const c=COOLER_CATALOG.find(x=>x.id===id); if(!c||gameState.cooler===id) return;
    if(gameState.usd<c.price) { haptic('error');soundError(); return; }
    gameState.usd-=c.price; gameState.cooler=id;
    haptic('success');soundBuy();
    if(e) showFloatingNumber(e.target.getBoundingClientRect().left,e.target.getBoundingClientRect().top,'-'+formatMoney(c.price),true);
    saveGame(); updateHeader(); renderRigViewer(); renderShop();
}

function buyUpgrade(id, e) {
    initAudio();
    const u=UPGRADE_CATALOG.find(x=>x.id===id); if(!u) return;
    if(gameState.usd<u.price) { haptic('error');soundError(); return; }
    gameState.usd-=u.price;
    if(u.effect==='add_slot') gameState.maxGpuSlots+=u.value;
    haptic('success');soundBuy();
    if(e) showFloatingNumber(e.target.getBoundingClientRect().left,e.target.getBoundingClientRect().top,'-'+formatMoney(u.price),true);
    saveGame(); updateHeader(); renderGpuSlots(); renderShop();
}

function switchCoin(k) { initAudio();haptic('light');soundClick(); gameState.currentCoin=k; renderExchange();updateHeader(); }

function sellAll() {
    initAudio();
    const am=gameState.coins[gameState.currentCoin];
    if(am<=0) { haptic('error');soundError(); return; }
    const pr=gameState.coinPrices[gameState.currentCoin]; const earned=am*pr;
    gameState.usd+=earned; gameState.totalEarned+=earned; gameState.coins[gameState.currentCoin]=0;
    haptic('success');soundSuccess(); saveGame(); updateHeader(); renderExchange();
}

function updateCoinPrices() {
    Object.keys(COIN_CATALOG).forEach(k => {
        const cn=COIN_CATALOG[k]; const cur=gameState.coinPrices[k];
        const ch=(Math.random()-0.5)*2*cn.volatility;
        gameState.coinPrices[k]=Math.max(cn.basePrice*0.5, cur*(1+ch));
        if(!gameState.priceHistory[k]) gameState.priceHistory[k]=[];
        gameState.priceHistory[k].push(gameState.coinPrices[k]);
        if(gameState.priceHistory[k].length>30) gameState.priceHistory[k].shift();
    });
    renderExchange();
}

// === ЦИКЛ ===
let lastTick=Date.now();
function gameTick() {
    const now=Date.now(); const delta=(now-lastTick)/1000; lastTick=now;
    const hr=calculateHashrate();
    if(hr>0) gameState.coins[gameState.currentCoin]+=hr*delta;
    
    const heat=calculateHeat();
    gameState.temperature+=heat*delta*0.08; // Чуть медленнее нагрев
    gameState.temperature-=0.4*delta; // Чуть медленнее остывание
    gameState.temperature=Math.max(35,Math.min(100,gameState.temperature));
    
    gameState.playTime+=delta;
    updateHeader(); updateMiningAnimation();
}

// === ИНИЦИАЛИЗАЦИЯ ===
function init() {
    loadGame();
    Object.keys(COIN_CATALOG).forEach(k => {
        if(!gameState.priceHistory[k]||gameState.priceHistory[k].length===0) gameState.priceHistory[k]=[gameState.coinPrices[k]];
    });
    if(!gameState.settings.animations) document.body.classList.add('no-animations');
    
    updateHeader(); renderGpuSlots(); renderRigViewer();
    
    document.getElementById('mineBtn').onclick = handleMineClick;
    document.getElementById('coolBtn').onclick = handleCoolClick;
    document.getElementById('sellBtn').onclick = sellAll;
    
    document.querySelectorAll('.tab-btn').forEach(b => b.onclick = () => {
        initAudio(); haptic('light'); soundClick();
        document.querySelectorAll('.tab-content').forEach(el=>el.classList.remove('active'));
        document.querySelectorAll('.tab-btn').forEach(el=>el.classList.remove('active'));
        document.getElementById('tab-'+b.dataset.tab).classList.add('active');
        b.classList.add('active');
        const tab=b.dataset.tab;
        if(tab==='farm'){renderGpuSlots();renderRigViewer();}
        else if(tab==='shop') renderShop();
        else if(tab==='exchange') renderExchange();
        else if(tab==='settings') renderSettings();
    });
    
    document.getElementById('toggleAnimations').onchange = (e) => { gameState.settings.animations=e.target.checked; document.body.classList.toggle('no-animations',!e.target.checked); haptic('light');soundClick();saveGame(); };
    document.getElementById('toggleVibration').onchange = (e) => { gameState.settings.vibration=e.target.checked; haptic('light');soundClick();saveGame(); };
    document.getElementById('toggleSound').onchange = (e) => { gameState.settings.sound=e.target.checked; if(e.target.checked){initAudio();soundClick();} haptic('light');saveGame(); };
    
    document.getElementById('slotPickerCancel').onclick = () => { closeSlotPicker();haptic('light');soundClick(); };
    document.getElementById('resetBtn').onclick = () => { document.getElementById('resetModal').classList.add('active');haptic('medium');soundClick(); };
    document.getElementById('resetCancelBtn').onclick = () => { document.getElementById('resetModal').classList.remove('active');haptic('light');soundClick(); };
    document.getElementById('resetConfirmBtn').onclick = () => { haptic('success');soundSuccess();resetGame(); };
    document.getElementById('offlineClaimBtn').onclick = () => { document.getElementById('offlineModal').classList.remove('active');haptic('success');soundSuccess();updateHeader(); };
    
    setInterval(gameTick, 1000);
    setInterval(updateCoinPrices, 10000);
    setInterval(saveGame, 5000);
    window.addEventListener('beforeunload', saveGame);
    console.log('🚀 Майнинг Ферма Balanced Local запущена!');
}

init();