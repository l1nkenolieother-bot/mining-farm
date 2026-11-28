/* ============================================
   TELEGRAM MINI APP: МАЙНИНГ ФЕРМА
   ============================================ */

// Инициализация Telegram WebApp
const tg = window.Telegram.WebApp;
tg.expand(); // Разворачиваем на весь экран
tg.ready();  // Сообщаем Telegram что приложение готово

// ============================================
// ДАННЫЕ ИГРЫ: ВИДЕОКАРТЫ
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

// ============================================
// ДАННЫЕ ИГРЫ: УЛУЧШЕНИЯ
// ============================================
const UPGRADE_CATALOG = [
    { id: 'cooler_basic', name: 'Базовый кулер', icon: '❄️', price: 100, effect: 'heat_reduce', value: 10, desc: 'Снижает нагрев на 10%' },
    { id: 'cooler_advanced', name: 'Жидкостное охлаждение', icon: '💧', price: 500, effect: 'heat_reduce', value: 25, desc: 'Снижает нагрев на 25%' },
    { id: 'slot_expansion', name: 'Расширение слотов', icon: '🔌', price: 300, effect: 'add_slot', value: 1, desc: '+1 слот для видеокарты' },
    { id: 'psu_upgrade', name: 'Мощный БП', icon: '🔋', price: 400, effect: 'efficiency', value: 10, desc: '+10% к эффективности' }
];

// ============================================
// ДАННЫЕ ИГРЫ: МОНЕТЫ
// ============================================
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
    usd: 100,                    // Начальный баланс в долларах
    coins: { BTC: 0, ETH: 0, TON: 0, DOGE: 0 },  // Баланс монет
    currentCoin: 'BTC',          // Текущая добываемая монета
    gpus: [],                    // Купленные видеокарты [{id, count}]
    upgrades: [],                // Купленные улучшения [{id, count}]
    temperature: 35,             // Температура (35-100)
    totalEarned: 0,              // Всего заработано $
    totalClicks: 0,              // Всего кликов
    playTime: 0,                 // Время в игре (секунды)
    lastSave: Date.now(),        // Время последнего сохранения
    coinPrices: {                // Текущие курсы монет
        BTC: 65000,
        ETH: 3500,
        TON: 5.5,
        DOGE: 0.15
    },
    priceHistory: {              // История курсов для графика
        BTC: [],
        ETH: [],
        TON: [],
        DOGE: []
    },
    settings: {
        animations: true,
        vibration: true
    }
};

// ============================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ============================================

// Форматирование чисел
function formatMoney(amount) {
    return '$' + amount.toFixed(2);
}

function formatCoin(amount) {
    return amount.toFixed(8);
}

function formatHashrate(mh) {
    if (mh >= 1000) return (mh / 1000).toFixed(2) + ' GH/s';
    return mh.toFixed(2) + ' MH/s';
}

function formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}ч ${m}м`;
}

// Виброотклик через Telegram API
function haptic(type = 'light') {
    if (gameState.settings.vibration && tg.HapticFeedback) {
        if (type === 'light') tg.HapticFeedback.impactOccurred('light');
        else if (type === 'medium') tg.HapticFeedback.impactOccurred('medium');
        else if (type === 'success') tg.HapticFeedback.notificationOccurred('success');
        else if (type === 'error') tg.HapticFeedback.notificationOccurred('error');
    }
}

// Плавающие цифры при клике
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

// Подсчёт общего хешрейта
function calculateHashrate() {
    let total = 0;
    gameState.gpus.forEach(gpuItem => {
        const gpu = GPU_CATALOG.find(g => g.id === gpuItem.id);
        if (gpu) {
            total += gpu.hashrate * gpuItem.count;
        }
    });
    
    // Бонус от улучшений эффективности
    const efficiencyUpgrade = gameState.upgrades.find(u => u.id === 'psu_upgrade');
    if (efficiencyUpgrade) {
        total *= (1 + efficiencyUpgrade.count * 0.1);
    }
    
    // Штраф за перегрев
    if (gameState.temperature >= 90) {
        total *= 0.5;
    }
    
    return total;
}

// Подсчёт тепловыделения
function calculateHeat() {
    let total = 0;
    gameState.gpus.forEach(gpuItem => {
        const gpu = GPU_CATALOG.find(g => g.id === gpuItem.id);
        if (gpu) {
            total += gpu.heat * gpuItem.count;
        }
    });
    
    // Снижение от улучшений охлаждения
    const basicCooler = gameState.upgrades.find(u => u.id === 'cooler_basic');
    const advCooler = gameState.upgrades.find(u => u.id === 'cooler_advanced');
    
    let reduction = 0;
    if (basicCooler) reduction += basicCooler.count * 10;
    if (advCooler) reduction += advCooler.count * 25;
    
    total *= (1 - reduction / 100);
    return Math.max(0, total);
}

// Количество слотов
function calculateSlots() {
    let slots = 3; // Базовое количество
    const slotUpgrade = gameState.upgrades.find(u => u.id === 'slot_expansion');
    if (slotUpgrade) {
        slots += slotUpgrade.count;
    }
    return slots;
}

// Цена следующего предмета (рост на 15%)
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
            console.error('Ошибка загрузки сохранения:', e);
        }
    }
    return false;
}

function resetGame() {
    localStorage.removeItem('miningFarmSave');
    location.reload();
}

// ============================================
// РЕНДЕРИНГ ИНТЕРФЕЙСА
// ============================================

function updateHeader() {
    document.getElementById('usdBalance').textContent = formatMoney(gameState.usd);
    document.getElementById('coinSymbol').textContent = gameState.currentCoin;
    document.getElementById('coinBalance').textContent = formatCoin(gameState.coins[gameState.currentCoin]);
    document.getElementById('hashrate').textContent = formatHashrate(calculateHashrate());
    
    const tempEl = document.getElementById('tempValue');
    tempEl.textContent = Math.floor(gameState.temperature) + '°C';
    
    // Цвет температуры
    tempEl.className = 'stat-value temp-value';
    if (gameState.temperature >= 90) tempEl.classList.add('hot');
    else if (gameState.temperature >= 70) tempEl.classList.add('warning');
    
    // Шкала температуры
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
    const heatPerSecond = calculateHeat();
    
    slotsContainer.innerHTML = '';
    
    // Рендерим купленные видеокарты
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
    
    // Пустые слоты
    const usedSlots = gameState.gpus.reduce((sum, g) => sum + g.count, 0);
    for (let i = usedSlots; i < slots; i++) {
        const emptySlot = document.createElement('div');
        emptySlot.className = 'empty-slot';
        emptySlot.innerHTML = `
            <div class="empty-slot-icon">🔲</div>
            <div class="empty-slot-text">Пустой слот</div>
        `;
        slotsContainer.appendChild(emptySlot);
    }
}

function renderShop() {
    const gpuShop = document.getElementById('gpuShop');
    const upgradeShop = document.getElementById('upgradeShop');
    
    // Рендер видеокарт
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
            <button class="shop-item-buy" ${!canAfford ? 'disabled' : ''}>
                ${formatMoney(price)}
            </button>
        `;
        
        const buyBtn = item.querySelector('.shop-item-buy');
        buyBtn.addEventListener('click', (e) => buyGPU(gpu.id, e));
        
        gpuShop.appendChild(item);
    });
    
    // Рендер улучшений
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
                <div class="shop-item-stats">
                    <span class="shop-item-stat">🔧 ${upgrade.desc}</span>
                </div>
                ${ownedCount > 0 ? `<div class="shop-item-owned">Куплено: ${ownedCount}</div>` : ''}
            </div>
            <button class="shop-item-buy" ${!canAfford ? 'disabled' : ''}>
                ${formatMoney(price)}
            </button>
        `;
        
        const buyBtn = item.querySelector('.shop-item-buy');
        buyBtn.addEventListener('click', (e) => buyUpgrade(upgrade.id, e));
        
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
        btn.innerHTML = `
            <div class="coin-btn-symbol">${coin.symbol}</div>
            <div class="coin-btn-name">${coinKey}</div>
        `;
        btn.addEventListener('click', () => switchCoin(coinKey));
        selector.appendChild(btn);
    });
    
    // Обновление информации о текущей монете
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
    
    // Отрисовка графика
    drawPriceChart();
}

function drawPriceChart() {
    const canvas = document.getElementById('priceChart');
    const ctx = canvas.getContext('2d');
    const history = gameState.priceHistory[gameState.currentCoin];
    
    // Установка размера canvas
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);
    
    const width = rect.width;
    const height = rect.height;
    
    ctx.clearRect(0, 0, width, height);
    
    if (history.length < 2) return;
    
    // Находим мин/макс для масштабирования
    const min = Math.min(...history);
    const max = Math.max(...history);
    const range = max - min || 1;
    
    // Рисуем линию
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
    
    // Градиент под линией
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
    
    document.getElementById('statTotalEarned').textContent = formatMoney(gameState.totalEarned);
    document.getElementById('statTotalClicks').textContent = gameState.totalClicks;
    document.getElementById('statPlayTime').textContent = formatTime(gameState.playTime);
    document.getElementById('statGpuCount').textContent = gameState.gpus.reduce((sum, g) => sum + g.count, 0);
}

// ============================================
// ИГРОВЫЕ ДЕЙСТВИЯ
// ============================================

// Клик / Разгон
function handleMineClick(e) {
    haptic('medium');
    gameState.totalClicks++;
    
    const hashrate = calculateHashrate();
    const bonus = hashrate * 0.1; // 10% от хешрейта за клик
    
    if (bonus > 0) {
        gameState.coins[gameState.currentCoin] += bonus;
        
        // Плавающая цифра
        const rect = e.target.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top;
        showFloatingNumber(x, y, '+' + formatCoin(bonus) + ' ' + gameState.currentCoin);
    }
    
    // Повышаем температуру
    gameState.temperature = Math.min(100, gameState.temperature + 2);
    
    updateHeader();
}

// Охлаждение
function handleCoolClick() {
    haptic('light');
    gameState.temperature = Math.max(35, gameState.temperature - 30);
    updateHeader();
    renderFarm();
}

// Покупка видеокарты
function buyGPU(gpuId, e) {
    const gpu = GPU_CATALOG.find(g => g.id === gpuId);
    if (!gpu) return;
    
    const owned = gameState.gpus.find(g => g.id === gpuId);
    const ownedCount = owned ? owned.count : 0;
    const price = getNextPrice(gpu.price, ownedCount);
    
    if (gameState.usd < price) {
        haptic('error');
        return;
    }
    
    // Проверка слотов
    if (calculateSlots() <= gameState.gpus.reduce((sum, g) => sum + g.count, 0)) {
        haptic('error');
        alert('Нет свободных слотов! Купите расширение.');
        return;
    }
    
    gameState.usd -= price;
    
    if (owned) {
        owned.count++;
    } else {
        gameState.gpus.push({ id: gpuId, count: 1 });
    }
    
    haptic('success');
    
    // Плавающая цифра
    const rect = e.target.getBoundingClientRect();
    showFloatingNumber(rect.left, rect.top, '-' + formatMoney(price), true);
    
    saveGame();
    updateHeader();
    renderShop();
    renderFarm();
}

// Покупка улучшения
function buyUpgrade(upgradeId, e) {
    const upgrade = UPGRADE_CATALOG.find(u => u.id === upgradeId);
    if (!upgrade) return;
    
    const owned = gameState.upgrades.find(u => u.id === upgradeId);
    const ownedCount = owned ? owned.count : 0;
    const price = getNextPrice(upgrade.price, ownedCount);
    
    if (gameState.usd < price) {
        haptic('error');
        return;
    }
    
    gameState.usd -= price;
    
    if (owned) {
        owned.count++;
    } else {
        gameState.upgrades.push({ id: upgradeId, count: 1 });
    }
    
    haptic('success');
    
    const rect = e.target.getBoundingClientRect();
    showFloatingNumber(rect.left, rect.top, '-' + formatMoney(price), true);
    
    saveGame();
    updateHeader();
    renderShop();
    renderFarm();
}

// Переключение монеты
function switchCoin(coinKey) {
    haptic('light');
    gameState.currentCoin = coinKey;
    renderExchange();
    updateHeader();
}

// Продажа всех монет
function sellAll() {
    const coinAmount = gameState.coins[gameState.currentCoin];
    if (coinAmount <= 0) {
        haptic('error');
        return;
    }
    
    const price = gameState.coinPrices[gameState.currentCoin];
    const earned = coinAmount * price;
    
    gameState.usd += earned;
    gameState.totalEarned += earned;
    gameState.coins[gameState.currentCoin] = 0;
    
    haptic('success');
    saveGame();
    updateHeader();
    renderExchange();
}

// ============================================
// ДИНАМИКА КУРСОВ МОНЕТ
// ============================================

function updateCoinPrices() {
    Object.keys(COIN_CATALOG).forEach(coinKey => {
        const coin = COIN_CATALOG[coinKey];
        const currentPrice = gameState.coinPrices[coinKey];
        
        // Случайное изменение в пределах волатильности
        const change = (Math.random() - 0.5) * 2 * coin.volatility;
        const newPrice = currentPrice * (1 + change);
        
        gameState.coinPrices[coinKey] = Math.max(coin.basePrice * 0.5, newPrice);
        
        // Добавляем в историю (максимум 30 точек)
        if (!gameState.priceHistory[coinKey]) {
            gameState.priceHistory[coinKey] = [];
        }
        gameState.priceHistory[coinKey].push(gameState.coinPrices[coinKey]);
        if (gameState.priceHistory[coinKey].length > 30) {
            gameState.priceHistory[coinKey].shift();
        }
    });
    
    renderExchange();
}

// ============================================
// ИГРОВОЙ ЦИКЛ
// ============================================

let lastTick = Date.now();

function gameTick() {
    const now = Date.now();
    const delta = (now - lastTick) / 1000; // Секунды с последнего тика
    lastTick = now;
    
    // Пассивный доход
    const hashrate = calculateHashrate();
    if (hashrate > 0) {
        const earned = hashrate * delta;
        gameState.coins[gameState.currentCoin] += earned;
    }
    
    // Температура: нагрев от видеокарт + естественное охлаждение
    const heat = calculateHeat();
    gameState.temperature += heat * delta * 0.1; // Нагрев
    gameState.temperature -= 0.5 * delta; // Естественное охлаждение
    gameState.temperature = Math.max(35, Math.min(100, gameState.temperature));
    
    // Время в игре
    gameState.playTime += delta;
    
    updateHeader();
}

// ============================================
// ОФФЛАЙН-ДОХОД
// ============================================

function checkOfflineEarnings() {
    const now = Date.now();
    const offlineSeconds = (now - gameState.lastSave) / 1000;
    
    if (offlineSeconds > 60) { // Минимум 1 минута оффлайн
        const hashrate = calculateHashrate();
        const offlineEarnings = hashrate * offlineSeconds * 0.5; // 50% эффективности оффлайн
        
        if (offlineEarnings > 0) {
            gameState.coins[gameState.currentCoin] += offlineEarnings;
            
            // Показываем модальное окно
            document.getElementById('offlineTime').textContent = formatTime(offlineSeconds);
            document.getElementById('offlineReward').textContent = 
                formatCoin(offlineEarnings) + ' ' + gameState.currentCoin;
            document.getElementById('offlineModal').classList.add('active');
            
            haptic('success');
        }
    }
}

// ============================================
// ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК
// ============================================

function switchTab(tabName) {
    haptic('light');
    
    // Убираем активный класс со всех вкладок и кнопок
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    
    // Активируем нужную
    document.getElementById('tab-' + tabName).classList.add('active');
    document.querySelector(`.tab-btn[data-tab="${tabName}"]`).classList.add('active');
    
    // Рендерим содержимое вкладки
    if (tabName === 'farm') renderFarm();
    else if (tabName === 'shop') renderShop();
    else if (tabName === 'exchange') renderExchange();
    else if (tabName === 'settings') renderSettings();
}

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================

function init() {
    // Загружаем сохранение
    const loaded = loadGame();
    
    // Инициализируем историю цен если пусто
    Object.keys(COIN_CATALOG).forEach(coinKey => {
        if (!gameState.priceHistory[coinKey] || gameState.priceHistory[coinKey].length === 0) {
            gameState.priceHistory[coinKey] = [gameState.coinPrices[coinKey]];
        }
    });
    
    // Проверяем оффлайн-доход
    if (loaded) {
        checkOfflineEarnings();
    }
    
    // Применяем настройки анимаций
    if (!gameState.settings.animations) {
        document.body.classList.add('no-animations');
    }
    
    // Первоначальный рендер
    updateHeader();
    renderFarm();
    
    // Обработчики кнопок
    document.getElementById('mineBtn').addEventListener('click', handleMineClick);
    document.getElementById('coolBtn').addEventListener('click', handleCoolClick);
    document.getElementById('sellBtn').addEventListener('click', sellAll);
    
    // Обработчики табов
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    
    // Обработчики настроек
    document.getElementById('toggleAnimations').addEventListener('change', (e) => {
        gameState.settings.animations = e.target.checked;
        if (e.target.checked) {
            document.body.classList.remove('no-animations');
        } else {
            document.body.classList.add('no-animations');
        }
        haptic('light');
        saveGame();
    });
    
    document.getElementById('toggleVibration').addEventListener('change', (e) => {
        gameState.settings.vibration = e.target.checked;
        haptic('light');
        saveGame();
    });
    
    // Сброс прогресса
    document.getElementById('resetBtn').addEventListener('click', () => {
        document.getElementById('resetModal').classList.add('active');
        haptic('medium');
    });
    
    document.getElementById('resetCancelBtn').addEventListener('click', () => {
        document.getElementById('resetModal').classList.remove('active');
        haptic('light');
    });
    
    document.getElementById('resetConfirmBtn').addEventListener('click', () => {
        haptic('success');
        resetGame();
    });
    
    // Забрать оффлайн-доход
    document.getElementById('offlineClaimBtn').addEventListener('click', () => {
        document.getElementById('offlineModal').classList.remove('active');
        haptic('success');
        updateHeader();
    });
    
    // Игровой цикл (каждую секунду)
    setInterval(gameTick, 1000);
    
    // Обновление курсов (каждые 10 секунд)
    setInterval(updateCoinPrices, 10000);
    
    // Автосохранение (каждые 5 секунд)
    setInterval(saveGame, 5000);
    
    // Сохранение при закрытии страницы
    window.addEventListener('beforeunload', saveGame);
    
    console.log('🚀 Майнинг Ферма запущена!');
}

// Запуск при загрузке
init();