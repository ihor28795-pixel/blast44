// ===== VBET BLAST MONITOR - УПРОЩЁННАЯ ВЕРСИЯ =====

class VBETBlastMonitor {
    constructor() {
        this.isActive = false;
        this.lastCoefficient = null;
        this.monitorInterval = null;
        this.init();
    }
    
    init() {
        console.log('🎯 VBET BLAST Monitor FIX запущен на:', window.location.href);
        
        // Проверяем, что мы на vbet.com
        if (!window.location.hostname.includes('vbet.com')) {
            console.log('⚠️ Не vbet.com сайт, выходим');
            return;
        }
        
        console.log('✅ Сайт vbet.com подтверждён, начинаем мониторинг');
        
        // Запускаем поиск элементов сразу
        this.startMonitoring();
        
        // Добавляем обработчик сообщений
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            this.handleMessage(request, sender, sendResponse);
            return true;
        });
    }
    
    // Упрощённый поиск коэффициентов
    findCoefficients() {
        const allElements = document.querySelectorAll('*');
        const coefficients = [];
        
        allElements.forEach(el => {
            if (!el || !el.textContent) return;
            
            const text = el.textContent.trim();
            const num = parseFloat(text.replace(/[^\d.,]/g, '').replace(',', '.'));
            
            // Проверяем, что это похоже на коэффициент BLAST (1.00 - 1000+)
            if (!isNaN(num) && num >= 1.00 && num <= 10000) {
                // Проверяем, что элемент виден
                const style = window.getComputedStyle(el);
                if (style.display !== 'none' && 
                    style.visibility !== 'hidden' && 
                    style.opacity !== '0' &&
                    el.offsetWidth > 0 &&
                    el.offsetHeight > 0) {
                    coefficients.push({ element: el, value: num, text: text });
                }
            }
        });
        
        console.log(`🔍 Найдено ${coefficients.length} возможных коэффициентов`);
        return coefficients;
    }
    
    // Получение текущего коэффициента
    getCurrentCoefficient() {
        const coefficients = this.findCoefficients();
        
        if (coefficients.length === 0) {
            return null;
        }
        
        // Берём самый большой коэффициент (обычно это текущий)
        const maxCoeff = Math.max(...coefficients.map(c => c.value));
        return maxCoeff;
    }
    
    // Запуск мониторинга
    startMonitoring() {
        if (this.isActive) {
            console.log('⚠️ Мониторинг уже запущен');
            return;
        }
        
        this.isActive = true;
        console.log('🚀 VBET BLAST Monitor FIX запущен');
        
        // Сканируем каждую секунду
        this.monitorInterval = setInterval(() => {
            this.scanPage();
        }, 1000);
        
        // Первое сканирование сразу
        setTimeout(() => this.scanPage(), 500);
    }
    
    // Остановка мониторинга
    stopMonitoring() {
        this.isActive = false;
        
        if (this.monitorInterval) {
            clearInterval(this.monitorInterval);
            this.monitorInterval = null;
        }
        
        console.log('⏹️ VBET BLAST Monitor FIX остановлен');
    }
    
    // Сканирование страницы
    scanPage() {
        const currentCoeff = this.getCurrentCoefficient();
        
        if (currentCoeff !== null && currentCoeff !== this.lastCoefficient) {
            this.lastCoefficient = currentCoeff;
            
            const data = {
                coefficient: currentCoeff,
                timestamp: new Date().toISOString(),
                url: window.location.href
            };
            
            console.log('🎯 Новый коэффициент VBET:', data);
            
            // Отправляем в background
            chrome.runtime.sendMessage({
                action: 'saveCoefficient',
                data: data
            });
            
            // Показываем индикатор
            this.showIndicator(data);
        }
    }
    
    // Показ индикатора на странице
    showIndicator(data) {
        let indicator = document.getElementById('vbet-blast-indicator');
        
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.id = 'vbet-blast-indicator';
            indicator.innerHTML = `
                <div style="
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: linear-gradient(135deg, #ff6b6b, #ee5a52);
                    color: white;
                    padding: 15px 20px;
                    border-radius: 10px;
                    box-shadow: 0 4px 20px rgba(255,107,107,0.3);
                    font-family: Arial, sans-serif;
                    font-size: 14px;
                    font-weight: bold;
                    z-index: 10000;
                    min-width: 200px;
                    border: 2px solid rgba(255,255,255,0.2);
                ">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div style="
                            width: 12px;
                            height: 12px;
                            background: #ff6b6b;
                            border-radius: 50%;
                            animation: pulse 2s infinite;
                        "></div>
                        <span>VBET BLAST FIX</span>
                    </div>
                    <div style="margin-top: 8px; font-size: 16px;">
                        Коэффициент: ${data.coefficient}
                    </div>
                    <div style="font-size: 12px; opacity: 0.9; margin-top: 4px;">
                        ${new Date().toLocaleTimeString()}
                    </div>
                </div>
                <style>
                    @keyframes pulse {
                        0% { opacity: 1; }
                        50% { opacity: 0.5; }
                        100% { opacity: 1; }
                    }
                </style>
            `;
            document.body.appendChild(indicator);
        } else {
            // Обновляем существующий
            const display = indicator.querySelector('div div:nth-child(2)');
            if (display) {
                display.textContent = `Коэффициент: ${data.coefficient}`;
            }
        }
        
        // Автоматическое скрытие через 5 секунд
        setTimeout(() => {
            if (indicator && indicator.parentNode) {
                indicator.style.transition = 'all 0.5s ease';
                indicator.style.opacity = '0';
                indicator.style.transform = 'translateY(-20px)';
                setTimeout(() => {
                    if (indicator && indicator.parentNode) {
                        indicator.parentNode.removeChild(indicator);
                    }
                }, 500);
            }
        }, 5000);
    }
    
    // Обработка сообщений
    handleMessage(request, sender, sendResponse) {
        console.log('📨 Получено сообщение:', request);
        
        switch (request.action) {
            case 'getCoefficient':
                const coefficient = this.getCurrentCoefficient();
                sendResponse({
                    coefficient: coefficient,
                    timestamp: new Date().toISOString(),
                    isActive: this.isActive
                });
                break;
                
            case 'getStatus':
                sendResponse({
                    isMonitoring: this.isActive,
                    lastCoefficient: this.lastCoefficient
                });
                break;
                
            case 'startMonitoring':
                this.startMonitoring();
                sendResponse({success: true, isMonitoring: this.isActive});
                break;
                
            case 'stopMonitoring':
                this.stopMonitoring();
                sendResponse({success: true, isMonitoring: this.isActive});
                break;
                
            default:
                sendResponse({error: 'Unknown action'});
        }
    }
}

// Запуск мониторинга
const vbetBlastMonitor = new VBETBlastMonitor();

// Экспорт для отладки
if (typeof window !== 'undefined') {
    window.vbetBlastMonitor = vbetBlastMonitor;
}

console.log('✅ VBET BLAST Monitor FIX полностью загружен');