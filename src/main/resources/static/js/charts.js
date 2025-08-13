/**
 * 차트 관리 클래스
 */
class ChartManager {
    constructor(configManager, uiManager) {
        this.configManager = configManager;
        this.uiManager = uiManager;
        this.clusterCharts = new ClusterCharts(this.configManager, this.uiManager);
        this.nodeCharts = new NodeCharts(this.configManager, this.uiManager);
        this.cacheCharts = new CacheCharts(this.configManager, this.uiManager);
        this.storageCharts = new StorageCharts(this.configManager, this.uiManager);
        this.networkCharts = new NetworkCharts(this.configManager, this.uiManager);
    }

    /**s
     * 기본 차트 초기화
     */
    initCharts() {
        this.clusterCharts.initAllCharts();
        this.nodeCharts.initAllCharts();
        this.cacheCharts.initAllCharts();
        this.storageCharts.initAllCharts();
        this.networkCharts.initAllCharts();
    }

    /**
     * 차트 업데이트
     */
    updateCharts(metrics) {
        this.updateClusterCharts(metrics);
        this.updateNodeCharts(metrics);
        this.updateCacheCharts(metrics);
        this.updateStorageCharts(metrics);
        this.updateNetworkCharts(metrics);
    }

    /**
     * 클러스터 차트 업데이트
     */
    updateClusterCharts(metrics) {
        if (!metrics) {
            console.log('클러스터 차트 업데이트: 데이터 없음');
            return;
        }
        
        console.log(`클러스터 차트 업데이트`);

        this.clusterCharts.updateAllCharts(metrics);
    }

    /**
     * 노드 차트 업데이트
     */
    updateNodeCharts(metrics) {
        if (!metrics || metrics.nodes.length === 0) {
            console.log('노드 차트 업데이트: 노드 데이터 없음');
            return;
        }
        
        console.log(`노드 차트 업데이트: ${metrics.nodes.length}개 노드`);

        this.nodeCharts.updateAllCharts(metrics);
    }

    /**
     * 캐시 데이터 업데이트
     */
    updateCacheCharts(metrics) {
        if (!metrics || metrics.nodes.length === 0) {
            console.log('캐시 차트 업데이트: 노드 데이터 없음');
            return;
        }
        
        console.log(`캐시 차트 업데이트: ${nodes.length}개 노드`);

        this.cacheCharts.updateAllCharts(metrics.nodes);
    }

    /**
     * 스토리지 차트 업데이트
     */
    updateStorageCharts(metrics) {
        if (!metrics || metrics.nodes.length === 0) {
            console.log('스토리지 차트 업데이트: 스토리지 데이터 없음');
            return;
        }

        console.log(`스토리지 차트 업데이트: ${metrics.nodes.length}개 노드`);

        this.storageCharts.updateAllCharts(metrics.nodes);
    }

    /**
     * 네트워크 차트 업데이트
     */
    updateNetworkCharts(metrics) {
        if (!metrics || metrics.nodes.length === 0) {
            console.log('네트워크 차트 업데이트: 노드 데이터 없음');
            return;
        }
        
        console.log(`네트워크 차트 업데이트: ${metrics.nodes.length}개 노드`);
        
        this.networkCharts.updateAllCharts(metrics.nodes);
    }

} 
