let balance = 0;
let hashrate = 1;

const balanceEl = document.getElementById('balance');
const hashrateEl = document.getElementById('hashrate');
const mineBtn = document.getElementById('mineBtn');

// Автомайнинг
setInterval(() => {
    balance += hashrate;
    updateUI();
}, 1000);

// Ручной майнинг
mineBtn.addEventListener('click', () => {
    balance += hashrate * 10;
    updateUI();
    
    // Анимация кнопки
    mineBtn.style.transform = 'scale(0.95)';
    setTimeout(() => {
        mineBtn.style.transform = 'scale(1)';
    }, 100);
});

// Улучшения
document.querySelectorAll('.upgrade-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const cost = parseInt(btn.dataset.cost);
        if (balance >= cost) {
            balance -= cost;
            hashrate += 1;
            updateUI();
            btn.style.background = 'rgba(0, 255, 0, 0.2)';
            setTimeout(() => {
                btn.style.background = '';
            }, 300);
        } else {
            btn.style.background = 'rgba(255, 0, 0, 0.2)';
            setTimeout(() => {
                btn.style.background = '';
            }, 300);
        }
    });
});

function updateUI() {
    balanceEl.textContent = balance.toLocaleString();
    hashrateEl.textContent = hashrate;
}

updateUI();