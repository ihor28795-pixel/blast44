// ===== BLAST MONITOR - POPUP SCRIPT =====

class BlastPopup {
    constructor() {
        this.isMonitoring = false;
        this.currentData = null;
        this.updateInterval = null;
        
        this.init();
    }
    
    init() {
        console.log('🎯 BLAST Popup инициализирован');
        
        // Получение элементов DOM
        this.getDOMElements();
        
        // Привязка событий
        this.bindEvents();
        
        // Загрузка данных
        this.loadData();
        
        // Запуск обновления
        this.startAutoUpdate();
    }
    
    getDOMElements() {
        // Статус
        this.statusDot = document.getElementById('statusDot');
        this.statusText = document.getElementById('statusText');
        
        // Основная информация
        this.currentCoefficient = document.getElementById('currentCoefficient');
        this.coefficientTime = document.getElementById('coefficientTime');
        this.gameState = document.getElementById('gameState');
        this.gameStateDetails = document.getElementById('gameStateDetails');
        
        // Кнопки
        this.startStopBtn = document.getElementById('startStopBtn');
        this.refreshBtn = document.getElementById('refreshBtn');
        
        // Статистика
        this.todayCount = document.getElementById('todayCount');
        this.maxCoefficient = document.getElementById('maxCoefficient');
        this.minCoefficient = document.getElementById('minCoefficient');
        this.avgCoefficient = document.getElementById('avgCoefficient');
        
        // Последние записи
        this.recentList = document.getElementById('recentList');
        
        // Дополнительные действия
        this.viewHistoryBtn = document.getElementById('viewHistoryBtn');
        this.exportBtn = document.getElementById('exportBtn');
        this.settingsBtn = document.getElementById('settingsBtn');
        
        // Индикатор обновления
        this.updateIndicator = document.getElementById('updateIndicator');
    }
    
    bindEvents() {
        // Кнопка запуска/остановки
        this.startStopBtn.addEventListener('click', () => {
            this.toggleMonitoring();
        });
        
        // Кнопка обновления
        this.refreshBtn.addEventListener('click', () => {
            this.refreshData();
        });
        
        // Дополнительные действия
        this.viewHistoryBtn.addEventListener('click', () => {
            this.openHistory();
        });
        
        this.exportBtn.addEventListener('click', () => {
            this.exportData();
        });
        
        this.settingsBtn.addEventListener('click', () => {
            this.openSettings();
        });
    }
    
    async toggleMonitoring() {
        this.showUpdateIndicator(true);
        
        try {
            const action = this.isMonitoring ? 'stopMonitoring' : 'startMonitoring';
            const response = await this.sendMessage({action});
            
            if (response.success) {
                this.isMonitoring = response.isMonitoring;
                this.updateStatus();
                console.log(`Мониторинг ${this.isMonitoring ? 'запущен' : 'остановлен'}`);
            } else {
                throw new Error('Ошибка переключения мониторинга');
            }
        } catch (error) {
            console.error('Ошибка переключения мониторинга:', error);
            this.showNotification('Ошибка переключения мониторинга', 'error');
        } finally {
            this.showUpdateIndicator(false);
        }
    }
    
    async refreshData() {
        this.showUpdateIndicator(true);
        
        try {
            await this.loadData();
            console.log('Данные обновлены');
        } catch (error) {
            console.error('Ошибка обновления данных:', error);
            this.showNotification('Ошибка обновления данных', 'error');
        } finally {
            this.showUpdateIndicator(false);
        }
    }
    
    async loadData() {
        try {
            // Получение статуса мониторинга
            const statusResponse = await this.sendMessage({action: 'getStatus'});
            if (statusResponse.success) {
                this.isMonitoring = statusResponse.isMonitoring;
                this.currentData = statusResponse.currentData;
            }
            
            // Обновление интерфейса
            this.updateStatus();
            this.updateMainInfo();
            this.updateStatistics();
            this.updateRecentList();
            
        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
            this.showErrorState();
        }
    }
    
    updateStatus() {
        if (this.statusDot && this.statusText) {
            if (this.isMonitoring) {
                this.statusDot.classList.add('active');
                this.statusText.textContent = 'Активен';
                this.startStopBtn.classList.add('active');
                this.startStopBtn.querySelector('.btn-text').textContent = 'Остановить';
                this.startStopBtn.querySelector('.btn-icon').textContent = '⏹️';
            } else {
                this.statusDot.classList.remove('active');
                this.statusText.textContent = 'Неактивен';
                this.startStopBtn.classList.remove('active');
                this.startStopBtn.querySelector('.btn-text').textContent = 'Запустить';
                this.startStopBtn.querySelector('.btn-icon').textContent = '▶️';
            }
        }
    }
    
    updateMainInfo() {
        if (this.currentData && this.currentData.coefficient) {
            // Текущий коэффициент
            if (this.currentCoefficient) {
                this.currentCoefficient.textContent = this.currentData.coefficient.toFixed(2);
                this.currentCoefficient.classList.remove('error');
            }
            
            // Время
            if (this.coefficientTime) {
                const time = new Date(this.currentData.timestamp || Date.now());
                this.coefficientTime.textContent = time.toLocaleTimeString('ru-RU');
            }
            
            // Состояние игры
            if (this.gameState && this.currentData.gameState) {
                const state = this.currentData.gameState;
                this.gameState.textContent = this.getGameStateText(state);
                this.gameStateDetails.textContent = this.getGameStateDetails(state);
            }
        } else {
            // Состояние отсутствия данных
            if (this.currentCoefficient) {
                this.currentCoefficient.textContent = '--';
                this.currentCoefficient.classList.add('error');
            }
            if (this.coefficientTime) {
                this.coefficientTime.textContent = '--:--:--';
            }
            if (this.gameState) {
                this.gameState.textContent = 'Нет данных';
                this.gameStateDetails.textContent = 'Откройте BLAST для мониторинга';
            }
        }
    }
    
    getGameStateText(state) {
        if (state.isPlaying) return 'Игра идет';
        if (state.phase === 'betting') return 'Ставки';
        if (state.phase === 'crashed') return 'Игра окончена';
        if (state.isActive) return 'Активна';
        return 'Не определено';
    }
    
    getGameStateDetails(state) {
        const details = [];
        if (state.phase) details.push(`Фаза: ${state.phase}`);
        if (state.timeLeft) details.push(`Время: ${state.timeLeft}с`);
        return details.join(' • ') || 'Ожидание...';
    }
    
    async updateStatistics() {
        try {
            // Получение данных за сегодня
            const todayResponse = await this.sendMessage({
                action: 'getHistoricalData',
                period: 'today'
            });
            
            if (todayResponse.success && todayResponse.data.length > 0) {
                const data = todayResponse.data;
                const coefficients = data.map(record => record.coefficient);
                
                // Обновление статистики
                if (this.todayCount) {
                    this.todayCount.textContent = data.length;
                }
                
                if (this.maxCoefficient) {
                    this.maxCoefficient.textContent = Math.max(...coefficients).toFixed(2);
                }
                
                if (this.minCoefficient) {
                    this.minCoefficient.textContent = Math.min(...coefficients).toFixed(2);
                }
                
                if (this.avgCoefficient) {
                    const avg = coefficients.reduce((sum, val) => sum + val, 0) / coefficients.length;
                    this.avgCoefficient.textContent = avg.toFixed(2);
                }
            } else {
                // Нет данных за сегодня
                this.setDefaultStatistics();
            }
        } catch (error) {
            console.error('Ошибка обновления статистики:', error);
            this.setDefaultStatistics();
        }
    }
    
    setDefaultStatistics() {
        if (this.todayCount) this.todayCount.textContent = '0';
        if (this.maxCoefficient) this.maxCoefficient.textContent = '0.00';
        if (this.minCoefficient) this.minCoefficient.textContent = '0.00';
        if (this.avgCoefficient) this.avgCoefficient.textContent = '0.00';
    }
    
    async updateRecentList() {
        try {
            const response = await this.sendMessage({
                action: 'getHistoricalData',
                period: 'today'
            });
            
            if (response.success && response.data.length > 0) {
                const recentData = response.data.slice(0, 5); // Последние 5 записей
                this.renderRecentList(recentData);
            } else {
                this.renderNoData();
            }
        } catch (error) {
            console.error('Ошибка обновления списка последних записей:', error);
            this.renderNoData();
        }
    }
    
    renderRecentList(data) {
        if (!this.recentList) return;
        
        const html = data.map(record => {
            const time = new Date(record.timestamp).toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit'
            });
            
            return `
                <div class="recent-item">
                    <span class="recent-coefficient">${record.coefficient.toFixed(2)}x</span>
                    <span class="recent-time">${time}</span>
                </div>
            `;
        }).join('');
        
        this.recentList.innerHTML = html;
    }
    
    renderNoData() {
        if (this.recentList) {
            this.recentList.innerHTML = '<div class="no-data">Нет данных</div>';
        }
    }
    
    showErrorState() {
        if (this.currentCoefficient) {
            this.currentCoefficient.textContent = 'Ошибка';
            this.currentCoefficient.classList.add('error');
        }
        if (this.gameState) {
            this.gameState.textContent = 'Ошибка загрузки';
            this.gameStateDetails.textContent = 'Проверьте подключение к BLAST';
        }
    }
    
    showUpdateIndicator(show) {
        if (this.updateIndicator) {
            if (show) {
                this.updateIndicator.classList.add('show');
            } else {
                this.updateIndicator.classList.remove('show');
            }
        }
    }
    
    showNotification(message, type = 'info') {
        // Простое уведомление через консоль
        console.log(`${type.toUpperCase()}: ${message}`);
        
        // Можно добавить более сложные уведомления при необходимости
    }
    
    openHistory() {
        chrome.tabs.create({
            url: chrome.runtime.getURL('dashboard.html')
        });
        window.close();
    }
    
    openSettings() {
        chrome.runtime.openOptionsPage();
        window.close();
    }
    
    async exportData() {
        this.showUpdateIndicator(true);
        
        try {
            const response = await this.sendMessage({action: 'exportData'});
            
            if (response.success) {
                // Создание файла для скачивания
                const dataStr = JSON.stringify(response.data, null, 2);
                const dataBlob = new Blob([dataStr], {type: 'application/json'});
                
                const url = URL.createObjectURL(dataBlob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `blast-monitor-data-${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                
                this.showNotification('Данные экспортированы', 'success');
            } else {
                throw new Error('Ошибка экспорта данных');
            }
        } catch (error) {
            console.error('Ошибка экспорта:', error);
            this.showNotification('Ошибка экспорта данных', 'error');
        } finally {
            this.showUpdateIndicator(false);
        }
    }
    
    sendMessage(message) {
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage(message, (response) => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve(response);
                }
            });
        });
    }
    
    startAutoUpdate() {
        // Обновление каждые 2 секунды
        this.updateInterval = setInterval(() => {
            this.updateMainInfo();
            this.updateStatistics();
            this.updateRecentList();
        }, 2000);
    }
    
    stopAutoUpdate() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }
}

// Инициализация при загрузке DOM
document.addEventListener('DOMContentLoaded', () => {
    const popup = new BlastPopup();
    
    // Очистка при закрытии popup
    window.addEventListener('beforeunload', () => {
        popup.stopAutoUpdate();
    });
});

console.log('🎯 BLAST Popup Script загружен');