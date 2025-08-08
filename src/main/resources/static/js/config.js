/**
 * 설정 관리 클래스
 */
class ConfigManager {
    constructor() {
        this.pollInterval = 15; // 기본값
    }

    /**
     * 설정 로드
     */
    async loadConfiguration() {
        try {
            const response = await fetch('/api/metrics/config');
            const config = await response.json();
            
            this.pollInterval = config.pollInterval || 15;
            console.log(`설정된 폴링 간격: ${this.pollInterval}초`);
            
            return config;
        } catch (error) {
            console.warn('설정 로드 실패, 기본값 사용:', error);
            this.pollInterval = 15;
            return { pollInterval: 15 };
        }
    }

    /**
     * 10분 기준 maxDataPoints 계산
     */
    calculateMaxDataPoints() {
        return Math.floor(600 / this.pollInterval);
    }

    /**
     * 폴링 간격 가져오기
     */
    getPollInterval() {
        return this.pollInterval;
    }

    /**
     * 폴링 간격 설정
     */
    setPollInterval(interval) {
        this.pollInterval = interval;
    }
} 