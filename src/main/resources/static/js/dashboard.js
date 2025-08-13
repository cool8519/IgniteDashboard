/**
 * Apache Ignite 모니터링 대시보드 메인 클래스
 */
class IgniteDashboard {
    constructor() {
        this.configManager = new ConfigManager();
        this.webSocketManager = new WebSocketManager();
        this.uiManager = new UIManager(this.configManager);
        this.chartManager = new ChartManager(this.configManager, this.uiManager);
        this.startTime = Date.now();
        this.collectionCount = 0;
        this.totalResponseTime = 0;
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
        this.initFooterStats();
    }
    
    /**
     * Footer 통계 초기화
     */
    initFooterStats() {
        // 초기 Footer 통계 설정
        document.getElementById('uptime').textContent = '0s';
        document.getElementById('collectionCount').textContent = '0';
        document.getElementById('avgResponseTime').textContent = '0';
        
        // Uptime 실시간 업데이트 타이머 시작
        this.startUptimeTimer();
        
        // 애플리케이션 정보 로드
        this.loadAppInfo();
    }
    
    /**
     * 애플리케이션 정보 로드
     */
    loadAppInfo() {
        fetch('/api/metrics/info')
            .then(response => response.json())
            .then(data => {
                // 버전 정보 업데이트
                const versionElement = document.querySelector('.footer-version');
                if (versionElement && data.version) {
                    versionElement.textContent = `v${data.version}`;
                }
            })
            .catch(error => {
                console.error('애플리케이션 정보 로드 실패:', error);
            });
    }
    
    /**
     * Uptime 실시간 업데이트 타이머 시작
     */
    startUptimeTimer() {
        setInterval(() => {
            const uptime = Date.now() - this.startTime;
            const uptimeText = this.formatUptime(uptime);
            document.getElementById('uptime').textContent = uptimeText;
        }, 1000); // 1초마다 업데이트
    }

    /**
     * Pause/Resume 버튼 초기화
     */
    initPauseResumeButton() {
        const pauseResumeBtn = document.getElementById('pauseResumeBtn');
        if (pauseResumeBtn) {
            pauseResumeBtn.addEventListener('click', () => {
                this.uiManager.togglePauseResume();
            });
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
        console.log('대시보드 업데이트 시작', metrics);
        const updateStartTime = Date.now();
        
        this.uiManager.updateData(metrics);
        this.chartManager.updateCharts(metrics);
        this.uiManager.updateLastUpdate();
        
        // Footer 통계 업데이트
        this.updateFooterStats(updateStartTime);
    }
    
    /**
     * Footer 통계 업데이트
     */
    updateFooterStats(updateStartTime) {
        // 수집 횟수 증가
        this.collectionCount++;
        
        // 응답 시간 계산 및 누적
        const responseTime = Date.now() - updateStartTime;
        this.totalResponseTime += responseTime;
        
        // Uptime 계산
        const uptime = Date.now() - this.startTime;
        const uptimeText = this.formatUptime(uptime);
        
        // 평균 응답 시간 계산
        const avgResponseTime = Math.round(this.totalResponseTime / this.collectionCount);
        
        // Footer 업데이트
        document.getElementById('uptime').textContent = uptimeText;
        document.getElementById('collectionCount').textContent = this.collectionCount.toLocaleString();
        document.getElementById('avgResponseTime').textContent = avgResponseTime;
    }
    
    /**
     * Uptime 포맷팅
     */
    formatUptime(milliseconds) {
        const seconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        
        if (days > 0) {
            return `${days}d ${hours % 24}h ${minutes % 60}m`;
        } else if (hours > 0) {
            return `${hours}h ${minutes % 60}m`;
        } else if (minutes > 0) {
            return `${minutes}m ${seconds % 60}s`;
        } else {
            return `${seconds}s`;
        }
    }
}

// 페이지 로드 시 대시보드 초기화
document.addEventListener('DOMContentLoaded', () => {
    new IgniteDashboard();
}); 