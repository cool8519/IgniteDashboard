/**
 * 캐시 탭 차트 초기화 및 업데이트
 */
class CacheCharts {
    constructor(configManager, uiManager) {
        this.configManager = configManager;
        this.uiManager = uiManager;
        this.charts = {}; // { cacheName: { entries, operations, hit, time } }
        this.dataHistory = {};
        this.initialized = false;
    }

    /**
     * 캐시 목록 조회
     */
    getCacheNames() {
        return Object.keys(this.charts);
    }

    /**
     * 특정 캐시가 존재하는지 확인
     */
    hasCache(cacheName) {
        return this.charts.hasOwnProperty(cacheName) && this.charts[cacheName];
    }

    /**
     * 캐시 개수 조회
     */
    getCacheCount() {
        return Object.keys(this.charts).length;
    }

    // 카드별 차트 초기화
    initAllCharts() {
        console.log('=== 캐시 차트 초기화 시작 ===');
        
        // 이미 초기화되었는지 확인
        if (this.initialized) {
            console.log('이미 초기화됨 - 스킵');
            return;
        }
        
        try {
            this.initialized = true;
            console.log('=== 캐시 차트 초기화 완료 ===');
        } catch (error) {
            console.error('캐시 차트 초기화 실패:', error);
        }
    }

    /**
     * 캐시 차트 초기화
     */
    initCacheCharts(cache) {
        // UI 캐시 카드 생성
        this._initCacheCard(cache);

        const cacheName = cache.name;
        const chartContainer = document.getElementById(`cache-${cacheName}-charts`);
        if (!chartContainer) {
            console.warn(`캐시 차트 컨테이너를 찾을 수 없음: cache-${cacheName}-charts`);
            return;
        }

        // 차트 컨테이너에 차트가 없을 때만 DOM 생성
        if (!document.getElementById(`cache-${cacheName}-entries-chart`)) {
            chartContainer.innerHTML = `
                <div class="col-6">
                    <div class="chart-wrapper cache-chart-container">
                        <canvas id="cache-${cacheName}-entries-chart"></canvas>
                    </div>
                </div>
                <div class="col-6">
                    <div class="chart-wrapper cache-chart-container">
                        <canvas id="cache-${cacheName}-operations-chart"></canvas>
                    </div>
                </div>
                <div class="col-6">
                    <div class="chart-wrapper cache-chart-container">
                        <canvas id="cache-${cacheName}-hit-chart"></canvas>
                    </div>
                </div>
                <div class="col-6">
                    <div class="chart-wrapper cache-chart-container">
                        <canvas id="cache-${cacheName}-time-chart"></canvas>
                    </div>
                </div>
            `;
        }

        if (!this.charts[cacheName]) {
            this.charts[cacheName] = {};
        }

        console.log(`${cacheName} 캐시 차트 초기화 시작`);
        if (!this.charts[cacheName].cacheEntries) {
            this.charts[cacheName].cacheEntries = this._createLineChart(`cache-${cacheName}-entries-chart`, 'Cache Entries');
        }
        if (!this.charts[cacheName].cacheOperations) {
            this.charts[cacheName].cacheOperations = this._createLineChart(`cache-${cacheName}-operations-chart`, 'Cache Operations');
        }
        if (!this.charts[cacheName].cacheHit) {
            this.charts[cacheName].cacheHit = this._createLineChart(`cache-${cacheName}-hit-chart`, 'Cache Hit');
        }
        if (!this.charts[cacheName].cacheTime) {
            this.charts[cacheName].cacheTime = this._createLineChart(`cache-${cacheName}-time-chart`, 'Average Time(ms)');
        }
        console.log(`${cacheName} 캐시 차트 초기화 완료`);
    }

    /**
     * 캐시 카드 초기화
     */
    _initCacheCard(cache) {
        const cacheListElement = document.getElementById('cacheList');
        if (!cacheListElement) return;

        // 기존에 없는 캐시만 추가
        const existingCards = new Map();
        Array.from(cacheListElement.children).forEach(card => {
            const id = card.getAttribute('id');
            if (id) existingCards.set(id, card);
        });

        const cardId = `cache-${cache.name}-card`;
        if (!existingCards.has(cardId)) {
            const cacheCard = this._createCacheCard(cache);
            cacheCard.setAttribute('id', cardId);
            cacheListElement.appendChild(cacheCard);
        }
    }

    /**
     * 캐시 카드 생성
     */
    _createCacheCard(cache) {
        const card = document.createElement('div');
        card.className = 'card cache-metric-card mb-3';
        
        card.innerHTML = `
            <div class="card-header">
                <div class="card-header-content">
                    <span class="card-header-title"><i class="fas fa-box"></i> ${cache.name}</span>
                    <span class="card-header-node-count">( ${cache.nodeCount} 노드 )</span>
                </div>
            </div>
            <div id="cache-${cache.name}-charts" class="row">
                <!-- 차트들이 여기에 동적으로 추가됩니다 -->
            </div>
        `;
        
        return card;
    }

    // 공통 차트 생성 함수 (노드별 시리즈 지원)
    _createLineChart(canvasId, title) {
        console.log(`차트 생성 시도: ${canvasId}`);
        
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.error(`캔버스 요소를 찾을 수 없음: ${canvasId}`);
            console.log('사용 가능한 캔버스 요소들:', document.querySelectorAll('canvas').length);
            return null;
        }
        
        console.log(`캔버스 요소 발견: ${canvasId}, 크기: ${canvas.width}x${canvas.height}`);
        
        // 기존 차트가 있는지 확인
        const existingChart = Chart.getChart(canvas);
        if (existingChart) {
            console.log(`기존 차트 발견: ${canvasId} - 재사용`);
            return existingChart;
        }
        
        // 캔버스 크기 설정
        canvas.style.width = '100%';
        canvas.style.height = '250px';
        
        try {
            const chart = new Chart(canvas, {
                type: 'line',
                data: {
                        labels: [],
                        datasets: []
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        title: {
                            display: true,
                            text: title,
                            align: 'start',
                                font: { size: 20, weight: 'bold' },
                            padding: { top: 10, bottom: 20 },
                            color: '#000000'
                        },
                        legend: {
                            display: true,
                            position: 'top',
                                labels: { 
                                    color: '#333', 
                                    font: { size: 11 },
                                    usePointStyle: true
                                }
                        }
                    },
                    scales: {
                            x: {
                                display: true,
                                title: {
                                    display: true,
                                    text: '시간'
                                }
                            },
                            y: { 
                                beginAtZero: true,
                                title: {
                                    display: true,
                                    text: '값'
                                }
                            }
                        },
                        interaction: {
                            intersect: false,
                            mode: 'index'
                    }
                }
            });
            
            // 데이터 히스토리 초기화
            this.dataHistory[canvasId] = {
                labels: [],
                datasets: {}
            };
            
            // 로딩 상태 제거
            const chartWrapper = canvas.closest('.chart-wrapper');
            if (chartWrapper) {
                chartWrapper.classList.remove('loading');
                console.log(`로딩 상태 제거: ${canvasId}`);
            }
            
            console.log(`차트 생성 성공: ${canvasId}`);
            return chart;
            
        } catch (error) {
            console.error(`차트 생성 실패: ${canvasId}`, error);
            return null;
        }
    }
    
    // 캐시 차트 데이터 업데이트 (metrics.nodes)
    updateAllCharts(nodes) {
        if (!this.initialized) {
            console.log('차트가 초기화되지 않음 - 초기화 시도');
            this.initAllCharts();
        }
        
        if (!nodes || nodes.length === 0) {
            console.log('업데이트할 노드 데이터가 없습니다');
            return;
        }
        
        const now = new Date().toLocaleTimeString();
        console.log(`캐시 차트 업데이트: ${nodes.length}개 노드, 시간: ${now}`);
        
        // 연결된 노드만 필터링
        const connectedNodes = nodes.filter(node => node.connected);
        
        if (connectedNodes.length === 0) {
            console.log('연결된 노드가 없습니다');
            // 연결된 노드가 없어도 차트는 업데이트 (0값으로)
            this._updateChartsWithNoData(now);
            return;
        }

        // 캐시별 데이터 수집
        const cacheMap = this._collectCacheData(connectedNodes);

        cacheMap.forEach(cache => {
            if (!this.hasCache(cache.name)) {
                this.initCacheCharts(cache);
            }
            this._updateCacheCharts(cache, now);
        });        
    }

    /**
     * 연결된 노드가 없을 때 차트 업데이트 (0값으로)
     */
    _updateChartsWithNoData(now) {
        // 초기화된 모든 캐시에 대해 0값으로 업데이트
        Object.keys(this.charts).forEach(cacheName => {
            const emptyData = {
                name: cacheName,
                entries: 0,
                operations: { gets: 0, puts: 0, removals: 0 },
                hit: 0,
                miss: 0,
                evictions: 0,
                avgGetTime: 0,
                avgPutTime: 0
            };
            this._updateCacheCharts(emptyData, now);
        });
    }
        
    /**
     * 캐시 데이터 수집
     */
    _collectCacheData(nodes) {
        const cacheMap = new Map();
        
        nodes.forEach(node => {
            if (node.connected && node.cacheMetrics) {
                Object.entries(node.cacheMetrics).forEach(([cacheName, metrics]) => {
                    if (!cacheMap.has(cacheName)) {
                        cacheMap.set(cacheName, this._createEmptyCacheData(cacheName));
                    }                    
                    const cache = cacheMap.get(cacheName);
                    this._aggregateCacheMetrics(cache, metrics);
                });
            }
        });

        // 캐시별 평균 계산
        this._calculateCacheAverages(cacheMap);

        return cacheMap;
    }

    /**
     * 캐시 메트릭 집계
     */
    _aggregateCacheMetrics(cache, metrics) {
        cache.entries += (metrics.CacheSize > 0) ? metrics.CacheSize : 0;
        cache.operations.gets += (metrics.CacheGets > 0) ? metrics.CacheGets : 0;
        cache.operations.puts += (metrics.CachePuts > 0) ? metrics.CachePuts : 0;
        cache.operations.removals += (metrics.CacheRemovals > 0) ? metrics.CacheRemovals : 0;
        cache.evictions += (metrics.CacheEvictions > 0) ? metrics.CacheEvictions : 0;
        cache.avgGetTime += (metrics.AverageGetTime > 0) ? metrics.AverageGetTime : 0;
        cache.avgPutTime += (metrics.AveragePutTime > 0) ? metrics.AveragePutTime : 0;
        cache.hit += (metrics.CacheHits > 0) ? metrics.CacheHits : 0;
        cache.miss += (metrics.CacheMisses > 0) ? metrics.CacheMisses : 0;
        cache.avgHitRate += (metrics.CacheHitPercentage > 0) ? metrics.CacheHitPercentage : 0;
        cache.nodeCount++;
    }

    /**
     * 캐시별 평균 계산
     */
    _calculateCacheAverages(cacheMap) {
        cacheMap.forEach(cache => {
            if (cache.nodeCount > 0) {
                cache.avgGetTime = Math.round(cache.avgGetTime / cache.nodeCount);
                cache.avgPutTime = Math.round(cache.avgPutTime / cache.nodeCount);
                cache.avgHitRate = Math.round(cache.avgHitRate / cache.nodeCount);
            }
        });
    }
    
    /**
     * 빈 캐시 데이터 구조 생성
     */
    _createEmptyCacheData(cacheName) {
        return {
            name: cacheName,
            entries: 0,
            operations: { gets: 0, puts: 0, removals: 0 },
            hit: 0,
            miss: 0,
            evictions: 0,
            avgGetTime: 0,
            avgPutTime: 0,
            avgHitRate: 0,
            nodeCount: 0
        };
    }

    /**
     * 캐시 차트 데이터 업데이트
     */
    _updateCacheCharts(cache, timestamp) {
        const cacheName = cache.name;

        if (this.charts[cacheName].cacheEntries) {
            this._updateChartWithData(
                this.charts[cacheName].cacheEntries, 
                `cache-${cacheName}-entries-chart`, 
                cache, 
                timestamp, 
                [cache.entries],
                ['Entry']
            );
        }
        if (this.charts[cacheName].cacheOperations) {
            this._updateChartWithData(
                this.charts[cacheName].cacheOperations, 
                `cache-${cacheName}-operations-chart`, 
                cache, 
                timestamp, 
                [cache.operations.gets, cache.operations.puts, cache.operations.removals],
                ['Get', 'Put', 'Remove']
            );
        }
        if (this.charts[cacheName].cacheHit) {
            this._updateChartWithData(
                this.charts[cacheName].cacheHit, 
                `cache-${cacheName}-hit-chart`, 
                cache, 
                timestamp, 
                [cache.hit, cache.miss, cache.evictions],
                ['Hit', 'Miss', 'Eviction']
            );
        }
        if (this.charts[cacheName].cacheTime) {
            this._updateChartWithData(
                this.charts[cacheName].cacheTime, 
                `cache-${cacheName}-time-chart`, 
                cache, 
                timestamp, 
                [cache.avgGetTime, cache.avgPutTime],
                ['Get', 'Put']
            );
        }
    }

    // 차트 데이터 업데이트 헬퍼 함수
    _updateChartWithData(chart, chartId, metrics, timestamp, values, labels) {
        if (!chart) {
            console.warn(`차트가 없음: ${chartId}`);
            return;
        }
        
        // 데이터 히스토리 가져오기
        const history = this.dataHistory[chartId];
        if (!history) {
            console.warn(`데이터 히스토리가 없음: ${chartId}`);
            return;
        }
        
        // 새 데이터 추가
        history.labels.push(timestamp);
        
        // 시리즈별 데이터 업데이트
        values.forEach((value, index) => {
            if (!history.datasets[index]) {
                history.datasets[index] = [];
            }
            history.datasets[index].push(value);
        });
        
        // 최대 데이터 포인트 유지
        if (history.labels.length > this.configManager.getMaxDataPoints()) {
            history.labels.shift();
            Object.keys(history.datasets).forEach(index => {
                if (history.datasets[index].length > this.configManager.getMaxDataPoints()) {
                    history.datasets[index].shift();
                }
            });
        }
        
        // 차트 데이터 업데이트
        chart.data.labels = [...history.labels];
        chart.data.datasets = [];
        
        labels.forEach((label, index) => {
            chart.data.datasets.push({
                label: `${label}`,
                data: [...history.datasets[index]],
                borderColor: this._getColor(index),
                backgroundColor: this._getColor(index, 0.1),
                tension: 0.1,
                borderWidth: 2,
                pointRadius: 0,
                pointHoverRadius: 4
            });
        });
        
        try {
            if (!this.uiManager.isPaused()) {
                chart.update();
                console.log(`차트 업데이트 성공: ${chartId}, 데이터셋: ${chart.data.datasets.length}개`);
            }
        } catch (error) {
            console.error(`차트 업데이트 실패: ${chartId}`, error);
        }
    }

    // 색상 팔레트 (노드별)
    _getColor(idx, alpha = 1) {
        const palette = [
            '#007bff', '#28a745', '#dc3545', '#ffc107', '#17a2b8', 
            '#6f42c1', '#fd7e14', '#20c997', '#6610f2', '#e83e8c',
            '#6c757d', '#198754', '#0d6efd', '#d63384', '#fd7e14'
        ];
        const color = palette[idx % palette.length];
        
        if (alpha < 1) {
            // HEX를 RGBA로 변환
            const r = parseInt(color.slice(1, 3), 16);
            const g = parseInt(color.slice(3, 5), 16);
            const b = parseInt(color.slice(5, 7), 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        }
        
        return color;
    }

    // 차트 리셋
    resetCharts() {
        console.log('차트 데이터 리셋 (차트 인스턴스는 유지)');
        
        Object.keys(this.charts).forEach(chartKey => {
            const chart = this.charts[chartKey];
            if (chart) {
                chart.data.labels = [];
                chart.data.datasets = [];
                chart.update('none');
            }
        });
        
        this.dataHistory = {};
        // initialized는 false로 설정하지 않음 - 차트 인스턴스는 유지
    }
} 