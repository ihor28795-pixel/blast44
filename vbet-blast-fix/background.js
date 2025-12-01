
// ===== BLAST GAME MONITOR - BACKGROUND SCRIPT =====

// Глобальные переменные
let isMonitoring = false;
let monitorInterval = null;
let currentData = {
    coefficient: null,
    gameState: null,
    timestamp: null,
    autoMode: false
};

// Инициализация при установке расширения
chrome.runtime.onInstalled.addListener(() => {
    console.log('BLAST Monitor Extension установлен');
    
    // Инициализация настроек по умолчанию
    chrome.storage.sync.get(['monitorInterval', 'autoStart', 'notifications'], (result) => {
        if (!result.monitorInterval) {
            chrome.storage.sync.set({
                monitorInterval: 5000, // 5 секунд
                autoStart: false,
                notifications: true,
                dailyReport: true
            });
        }
    });
    
    // Создание иконки для отслеживания состояния
    updateIcon();
});

// Обработка сообщений от content script и popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('Получено сообщение:', request);
    
    switch (request.action) {
        case 'startMonitoring':
            startMonitoring();
            sendResponse({success: true, isMonitoring: isMonitoring});
            break;
            
        case 'stopMonitoring':
            stopMonitoring();
            sendResponse({success: true, isMonitoring: isMonitoring});
            break;
            
        case 'getStatus':
            chrome.storage.local.get(['lastUpdate'], (result) => {
                sendResponse({
                    isMonitoring: isMonitoring,
                    currentData: currentData,
                    lastUpdate: result.lastUpdate
                });
            });
            return true; // Асинхронный ответ
            break;
            
        case 'saveCoefficient':
            saveCoefficient(request.data);
            sendResponse({success: true});
            break;
            
        case 'getHistoricalData':
            getHistoricalData(request.period).then(data => {
                sendResponse({success: true, data: data});
            });
            return true; // Асинхронный ответ
            
        case 'exportData':
            exportData().then(data => {
                sendResponse({success: true, data: data});
            });
            return true;
            
        default:
            sendResponse({success: false, error: 'Unknown action'});
    }
    
    return true;
});

// Функция запуска мониторинга
function startMonitoring() {
    if (isMonitoring) {
        console.log('Мониторинг уже активен');
        return;
    }
    
    isMonitoring = true;
    console.log('🚀 Запуск мониторинга BLAST');
    
    // Запуск интервала мониторинга
    chrome.storage.sync.get(['monitorInterval'], (result) => {
        const interval = result.monitorInterval || 5000;
        
        monitorInterval = setInterval(() => {
            // Отправка запроса на активную вкладку BLAST
            chrome.tabs.query({url: ["*://*.vbet.com/*", "*://vbet.com/*", "*://www.vbet.com/*"]}, (tabs) => {
                if (tabs.length > 0) {
                    chrome.tabs.sendMessage(tabs[0].id, {
                        action: 'getCoefficient'
                    });
                }
            });
        }, interval);
    });
    
    // Уведомление о запуске
    if (chrome.notifications) {
        chrome.notifications.create({
            type: 'basic',
            iconUrl: 'icons/icon128.png',
            title: 'BLAST Monitor',
            message: 'Мониторинг запущен'
        });
    }
    
    updateIcon();
}

// Функция остановки мониторинга
function stopMonitoring() {
    if (!isMonitoring) {
        console.log('Мониторинг не активен');
        return;
    }
    
    isMonitoring = false;
    console.log('⏹️ Остановка мониторинга BLAST');
    
    if (monitorInterval) {
        clearInterval(monitorInterval);
        monitorInterval = null;
    }
    
    // Уведомление об остановке
    if (chrome.notifications) {
        chrome.notifications.create({
            type: 'basic',
            iconUrl: 'icons/icon128.png',
            title: 'BLAST Monitor',
            message: 'Мониторинг остановлен'
        });
    }
    
    updateIcon();
}

// Сохранение коэффициента
function saveCoefficient(data) {
    const record = {
        id: Date.now(),
        coefficient: data.coefficient,
        gameState: data.gameState,
        timestamp: new Date().toISOString(),
        date: new Date().toDateString(),
        hour: new Date().getHours(),
        minute: new Date().getMinutes()
    };
    
    // Сохранение в Chrome Storage
    chrome.storage.local.get(['coefficientHistory'], (result) => {
        const history = result.coefficientHistory || [];
        history.unshift(record);
        
        // Ограничиваем историю последними 10000 записями
        if (history.length > 10000) {
            history.splice(10000);
        }
        
        chrome.storage.local.set({
            coefficientHistory: history,
            lastUpdate: record.timestamp
        });
        
        console.log('✅ Коэффициент сохранен:', record);
        
        // Проверка на значительное изменение коэффициента
        checkCoefficientChange(record);
    });
}

// Проверка изменений коэффициента
function checkCoefficientChange(newRecord) {
    chrome.storage.local.get(['coefficientHistory'], (result) => {
        const history = result.coefficientHistory || [];
        if (history.length > 1) {
            const prevRecord = history[1];
            const change = Math.abs(newRecord.coefficient - prevRecord.coefficient);
            
            if (change > 0.1 && chrome.notifications) { // Изменение больше 0.1
                chrome.notifications.create({
                    type: 'basic',
                    iconUrl: 'icons/icon128.png',
                    title: 'BLAST Monitor - Изменение!',
                    message: `Коэффициент изменился с ${prevRecord.coefficient} на ${newRecord.coefficient}`
                });
            }
        }
    });
}

// Получение исторических данных
function getHistoricalData(period = 'today') {
    return new Promise((resolve) => {
        chrome.storage.local.get(['coefficientHistory'], (result) => {
            const history = result.coefficientHistory || [];
            const now = new Date();
            
            let filteredData;
            switch (period) {
                case 'today':
                    filteredData = history.filter(record => {
                        const recordDate = new Date(record.timestamp);
                        return recordDate.toDateString() === now.toDateString();
                    });
                    break;
                    
                case 'week':
                    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    filteredData = history.filter(record => {
                        return new Date(record.timestamp) >= weekAgo;
                    });
                    break;
                    
                case 'month':
                    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                    filteredData = history.filter(record => {
                        return new Date(record.timestamp) >= monthAgo;
                    });
                    break;
                    
                default:
                    filteredData = history;
            }
            
            resolve(filteredData);
        });
    });
}

// Экспорт данных
function exportData() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['coefficientHistory'], (result) => {
            const history = result.coefficientHistory || [];
            const exportData = {
                exportDate: new Date().toISOString(),
                totalRecords: history.length,
                data: history,
                statistics: calculateStatistics(history)
            };
            
            resolve(exportData);
        });
    });
}

// Расчет статистики
function calculateStatistics(data) {
    if (data.length === 0) return null;
    
    const coefficients = data.map(record => record.coefficient);
    const min = Math.min(...coefficients);
    const max = Math.max(...coefficients);
    const avg = coefficients.reduce((sum, val) => sum + val, 0) / coefficients.length;
    
    return {
        totalRecords: data.length,
        min: min,
        max: max,
        average: avg,
        firstRecord: data[data.length - 1]?.timestamp,
        lastRecord: data[0]?.timestamp
    };
}

// Обновление иконки (упрощенная версия без иконок)
function updateIcon() {
    // Изменяем заголовок для показа состояния
    const title = isMonitoring ? 'BLAST Monitor - Активен' : 'BLAST Monitor';
    chrome.action.setTitle({title: title});
}

// Обработка вкладок
chrome.tabs.onActivated.addListener((activeInfo) => {
    chrome.tabs.get(activeInfo.tabId, (tab) => {
        if (tab.url && (tab.url.includes('vbet.com') || tab.url.includes('vbet-'))) {
            console.log('Активирована BLAST вкладка');
            // Можно добавить автоматический запуск мониторинга
        }
    });
});

// Обработка обновления вкладок
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url && 
        (tab.url.includes('vbet.com') || tab.url.includes('vbet-'))) {
        console.log('BLAST страница загружена');
        
        // Автоматический запуск мониторинга, если включен
        chrome.storage.sync.get(['autoStart'], (result) => {
            if (result.autoStart && !isMonitoring) {
                startMonitoring();
            }
        });
    }
});

console.log('🎯 BLAST Monitor Background Script загружен');

// Тестовая функция для проверки уведомлений
function testNotification() {
    if (chrome.notifications) {
        chrome.notifications.create({
            type: 'basic',
            iconUrl: 'icons/icon128.png',
            title: 'Тестовое уведомление',
            message: 'Это тестовое уведомление от BLAST Monitor',
            priority: 1
        });
    } else {
        console.error('Chrome notifications API не доступен');
    }
}

// Вызываем тестовое уведомление при загрузке
setTimeout(testNotification, 2000);