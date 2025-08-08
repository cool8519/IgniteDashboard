/**
 * Apache Ignite 모니터링 대시보드 메인 클래스
 */
class IgniteDashboard {
    constructor() {
        this.configManager = new ConfigManager();
        this.webSocketManager = new WebSocketManager();
        this.uiManager = new UIManager(this.configManager);
        this.chartManager = new ChartManager(this.configManager, this.uiManager);
        this.lastMetrics = null;
        this.isPaused = false;
        this.init();
    }

    /**
     * 초기화
     */
    async init() {
        await this.configManager.loadConfiguration();
        this.connectWebSocket();
        this.initCharts();
        this.loadInitialData();
        this.initPauseResumeButton();
    }

    /**
     * Pause/Resume 버튼 초기화
     */
    initPauseResumeButton() {
        const pauseResumeBtn = document.getElementById('pauseResumeBtn');
        if (pauseResumeBtn) {
            pauseResumeBtn.addEventListener('click', () => {
                this.togglePauseResume();
            });
        }
    }

    /**
     * Pause/Resume 토글
     */
    togglePauseResume() {
        this.isPaused = !this.isPaused;
        const pauseResumeBtn = document.getElementById('pauseResumeBtn');
        
        if (this.isPaused) {
            // Pause 상태
            this.uiManager.setPaused(true);
            pauseResumeBtn.innerHTML = '<i class="fas fa-play"></i> Resume';
            pauseResumeBtn.classList.add('paused');
            console.log('업데이트 일시정지됨');
        } else {
            // Resume 상태
            this.uiManager.setPaused(false);
            pauseResumeBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
            pauseResumeBtn.classList.remove('paused');
            console.log('업데이트 재개됨');
        }
    }

    /**
     * WebSocket 연결
     */
    connectWebSocket() {
        this.webSocketManager.connect(
            (metrics) => this.updateDashboard(metrics),
            (connected) => this.uiManager.updateConnectionStatus(connected)
        );
    }

    /**
     * 차트 초기화
     */
    initCharts() {
        console.log('차트 초기화 시작');
        
        this.chartManager.initCharts();
        
        console.log('차트 초기화 완료');
    }


    /**
     * 초기 데이터 로드
     */
    loadInitialData() {
        fetch('/api/metrics/cluster')
            .then(response => response.json())
            .then(data => this.updateDashboard(data))
            .catch(error => console.error('초기 데이터 로드 실패:', error));
    }

    /**
     * 대시보드 업데이트
     */
    updateDashboard(metrics) {
        if (!this.isPaused) {
            console.log('대시보드 업데이트 시작', metrics);
            
            this.uiManager.updateData(metrics);
            this.chartManager.updateCharts(metrics);
            this.uiManager.updateLastUpdate();
        }
    }
}

// 페이지 로드 시 대시보드 초기화
document.addEventListener('DOMContentLoaded', () => {
    new IgniteDashboard();
}); 