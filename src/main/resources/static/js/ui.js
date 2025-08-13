/**
 * UI 관리 클래스
 */
class UIManager {
    constructor(configManager) {
        this.configManager = configManager;
        this.lastUpdateTime = null;
        this.nextUpdateTime = null;
        this.countdownTimer = null;
        this.paused = false;
    }
    
    /**
     * 연결 상태 업데이트
     */
    updateConnectionStatus(connected) {
        const statusElement = document.getElementById('connectionStatus');
        if (!statusElement) return;

        if (connected) {
            statusElement.className = 'badge bg-success';
            statusElement.innerHTML = '<i class="fas fa-circle"></i> 연결됨';
        } else {
            statusElement.className = 'badge bg-danger';
            statusElement.innerHTML = '<i class="fas fa-circle"></i> 연결 끊김';
        }
    }

    updateData(metrics) {
        this.updateOverview(metrics);
    }

    /**
     * 개요 정보 업데이트
     */
    updateOverview(metrics) {
        this.updateElement('totalNodes', metrics.totalNodes);
        this.updateElement('activeNodes', metrics.activeNodes);
        
        const clusterStatus = metrics.nodes.some(node => node.connected) ? '정상' : '비정상';
        this.updateElement('clusterStatus', clusterStatus);
    }

    /**
     * 마지막 업데이트 시간 업데이트
     */
    updateLastUpdate() {
        // pause 상태가 아닐 때만 업데이트
        if (this.paused) {
            return;
        }

        const now = new Date();
        this.lastUpdateTime = now;
        const timeString = now.toLocaleTimeString('ko-KR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
        this.updateElement('lastUpdate', timeString);
        this.startCountdownTimer();
    }

    /**
     * 요소 업데이트 헬퍼
     */
    updateElement(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = value;
        }
    }

    /**
     * 카운트다운 타이머 시작
     */
    startCountdownTimer() {
        // pause 상태면 타이머 시작하지 않음
        if (this.paused) {
            return;
        }

        clearInterval(this.countdownTimer);
        const pollInterval = this.configManager.getPollInterval();
        document.getElementById('nextUpdate').textContent = `${pollInterval.toString()-1}` + ' sec';
        this.nextUpdateTime = new Date(Date.now() + pollInterval * 1000);
        this.countdownTimer = setInterval(() => {
            this.updateCountdown();
        }, 1000);        
    }

    /**
     * 카운트다운 업데이트
     */
    updateCountdown() {
        // pause 상태면 타이머 중지
        if (this.paused) {
            clearInterval(this.countdownTimer);
            return;
        }

        const timeLeft = Math.max(0, Math.floor((this.nextUpdateTime - new Date()) / 1000));
        const nextUpdateElement = document.getElementById('nextUpdate');
        if (nextUpdateElement) {
            if (timeLeft > 0) {
                nextUpdateElement.textContent = `${timeLeft.toString()}` + ' sec';
            } else {
                nextUpdateElement.textContent = '0 sec';
                clearInterval(this.countdownTimer);
            }
        }
    }

    /**
     * Pause/Resume 토글
     */
    togglePauseResume() {
        this.paused = !this.paused;
        const pauseResumeBtn = document.getElementById('pauseResumeBtn');
        const nextUpdateElement = document.getElementById('nextUpdate');
        
        if (this.paused) {
            // Pause 상태
            clearInterval(this.countdownTimer);
            this.countdownTimer = null;
            nextUpdateElement.textContent = 'Paused';
            pauseResumeBtn.innerHTML = '<i class="fas fa-play"></i> Resume';
            pauseResumeBtn.classList.add('paused');
            console.log('업데이트 일시정지됨');
        } else {
            // Resume 상태
            nextUpdateElement.textContent = 'Waiting...';
            pauseResumeBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
            pauseResumeBtn.classList.remove('paused');
            console.log('업데이트 재개됨');
        }
    }

    /**
     * Pause 상태 확인
     */ 
    isPaused() {
        return this.paused;
    }    
} 