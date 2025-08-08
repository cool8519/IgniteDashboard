/**
 * 캐시/데이터 탭 차트 초기화 및 업데이트
 */
class CacheCharts {
    constructor(configManager, uiManager) {
        this.configManager = configManager;
        this.uiManager = uiManager;
        this.charts = {};
        this.dataHistory = {};
        this.maxDataPoints = 40;
        this.initialized = false;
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
            console.log('=== 네트워크 차트 초기화 완료 ===');
        } catch (error) {
            console.error('네트워크 차트 초기화 실패:', error);
        }
    }

    /**
     * 캐시 차트 초기화
     */
    initCacheCharts(cacheName) {
        // 이미 차트가 있으면 아무 작업도 하지 않음
        if (this.charts[`${cacheName}-entries`] &&
            this.charts[`${cacheName}-operations`] &&
            this.charts[`${cacheName}-hit`] &&
            this.charts[`${cacheName}-time`]) {
            return;
        }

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

        this.initCacheEntriesChart(cacheName);
        this.initCacheOperationsChart(cacheName);
        this.initCacheHitChart(cacheName);
        this.initCacheTimeChart(cacheName);

        // 데이터 히스토리 초기화 (최초 1회만)
        if (!this.dataHistory[cacheName]) {
            this.dataHistory[cacheName] = {
                timestamps: [],
                entries: [],
                gets: [],
                puts: [],
                removals: [],
                hits: [],
                misses: [],
                evictions: [],
                avgGetTime: [],
                avgPutTime: []
            };
        }
    }

    /**
     * 캐시 엔트리 차트 초기화
     */
    initCacheEntriesChart(cacheName) {
        const canvas = document.getElementById(`cache-${cacheName}-entries-chart`);
        if (!canvas) return;

        this.charts[`${cacheName}-entries`] = new Chart(canvas, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Entry',
                    data: [],
                    borderColor: 'rgb(75, 192, 192)',
                    backgroundColor: 'rgba(75, 192, 192, 0.1)',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: '갯수',
                        align: 'start',
                        font: {
                          size: 20,
                          weight: 'bold'
                        },
                        padding: {
                          top: 10,
                          bottom: 20
                        },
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
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    /**
     * 캐시 작업 차트 초기화
     */
    initCacheOperationsChart(cacheName) {
        const canvas = document.getElementById(`cache-${cacheName}-operations-chart`);
        if (!canvas) return;

        this.charts[`${cacheName}-operations`] = new Chart(canvas, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Get',
                    data: [],
                    borderColor: 'rgb(255, 99, 132)',
                    backgroundColor: 'rgba(255, 99, 132, 0.1)',
                    tension: 0.1
                }, {
                    label: 'Put',
                    data: [],
                    borderColor: 'rgb(54, 162, 235)',
                    backgroundColor: 'rgba(54, 162, 235, 0.1)',
                    tension: 0.1
                }, {
                    label: 'Removal',
                    data: [],
                    borderColor: 'rgb(255, 159, 64)',
                    backgroundColor: 'rgba(255, 159, 64, 0.1)',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Opertation',
                        align: 'start',
                        font: {
                          size: 20,
                          weight: 'bold'
                        },
                        padding: {
                          top: 10,
                          bottom: 20
                        },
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
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    /**
     * 캐시 히트 차트 초기화
     */
    initCacheHitChart(cacheName) {
        const canvas = document.getElementById(`cache-${cacheName}-hit-chart`);
        if (!canvas) return;

        this.charts[`${cacheName}-hit`] = new Chart(canvas, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Hit',
                    data: [],
                    borderColor: 'rgb(40, 167, 69)',
                    backgroundColor: 'rgba(40, 167, 69, 0.1)',
                    tension: 0.1
                }, {
                    label: 'Miss',
                    data: [],
                    borderColor: 'rgb(220, 53, 69)',
                    backgroundColor: 'rgba(220, 53, 69, 0.1)',
                    tension: 0.1
                }, {
                    label: 'Eviction',
                    data: [],
                    borderColor: 'rgb(255, 193, 7)',
                    backgroundColor: 'rgba(255, 193, 7, 0.1)',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: '캐시 적중',
                        align: 'start',
                        font: {
                          size: 20,
                          weight: 'bold'
                        },
                        padding: {
                          top: 10,
                          bottom: 20
                        },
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
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    /**
     * 캐시 시간 차트 초기화
     */
    initCacheTimeChart(cacheName) {
        const canvas = document.getElementById(`cache-${cacheName}-time-chart`);
        if (!canvas) return;

        this.charts[`${cacheName}-time`] = new Chart(canvas, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Get (ms)',
                    data: [],
                    borderColor: 'rgb(102, 16, 242)',
                    backgroundColor: 'rgba(102, 16, 242, 0.1)',
                    tension: 0.1
                }, {
                    label: 'Put (ms)',
                    data: [],
                    borderColor: 'rgb(255, 64, 129)',
                    backgroundColor: 'rgba(255, 64, 129, 0.1)',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: '평균 작업 시간',
                        align: 'start',
                        font: {
                          size: 20,
                          weight: 'bold'
                        },
                        padding: {
                          top: 10,
                          bottom: 20
                        },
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
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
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
        const cacheMap = this.collectCacheData(nodes);
        
        // UI 업데이트 (카드 생성)
        this.updateCacheList(nodes);
        
        // 차트 초기화 및 업데이트 (카드 생성 후)
        setTimeout(() => {
            cacheMap.forEach(cache => {
                this.initCacheCharts(cache.name);
                this.updateCacheData(cache, this.configManager.calculateMaxDataPoints());
            });
        }, 100);
    }


    /**
     * 캐시 데이터 수집
     */
    collectCacheData(nodes) {
        const cacheMap = new Map();
        
        nodes.forEach(node => {
            if (node.connected && node.cacheMetrics) {
                Object.entries(node.cacheMetrics).forEach(([cacheName, metrics]) => {
                    if (!cacheMap.has(cacheName)) {
                        cacheMap.set(cacheName, {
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
                        });
                    }
                    
                    const cache = cacheMap.get(cacheName);
                    cache.entries += metrics.CacheSize || 0;
                    cache.operations.gets += metrics.CacheGets || 0;
                    cache.operations.puts += metrics.CachePuts || 0;
                    cache.operations.removals += metrics.CacheRemovals || 0;
                    cache.evictions += metrics.CacheEvictions || 0;
                    cache.avgGetTime += metrics.AverageGetTime || 0;
                    cache.avgPutTime += metrics.AveragePutTime || 0;
                    cache.hit += metrics.CacheHits || 0;
                    cache.miss += metrics.CacheMisses || 0;
                    cache.avgHitRate += metrics.CacheHitPercentage || 0;
                    cache.nodeCount++;
                });
            }
        });

        // 캐시별 평균 계산
        cacheMap.forEach(cache => {
            if (cache.nodeCount > 0) {
                cache.avgGetTime = Math.round(cache.avgGetTime / cache.nodeCount);
                cache.avgPutTime = Math.round(cache.avgPutTime / cache.nodeCount);
                cache.avgHitRate = Math.round(cache.avgHitRate / cache.nodeCount);
            }
        });

        return cacheMap;
    }

    /**
     * 캐시 목록 업데이트
     */
    updateCacheList(nodes) {
        const cacheListElement = document.getElementById('cacheList');
        if (!cacheListElement) return;

        // 기존에 없는 캐시만 추가
        // 기존 캐시 카드 id: cache-<cacheName>-card
        // 기존 캐시 카드 목록을 Map으로 관리
        const existingCards = new Map();
        Array.from(cacheListElement.children).forEach(card => {
            const id = card.getAttribute('id');
            if (id) existingCards.set(id, card);
        });

        // 모든 노드에서 캐시 정보 수집
        const cacheMap = new Map();
        
        nodes.forEach(node => {
            if (node.connected && node.cacheMetrics) {
                Object.entries(node.cacheMetrics).forEach(([cacheName, metrics]) => {
                    if (!cacheMap.has(cacheName)) {
                        cacheMap.set(cacheName, {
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
                        });
                    }
                    
                    const cache = cacheMap.get(cacheName);
                    cache.entries += metrics.CacheSize || 0;
                    cache.operations.gets += metrics.CacheGets || 0;
                    cache.operations.puts += metrics.CachePuts || 0;
                    cache.operations.removals += metrics.CacheRemovals || 0;
                    cache.evictions += metrics.CacheEvictions || 0;
                    cache.avgGetTime += metrics.AverageGetTime || 0;
                    cache.avgPutTime += metrics.AveragePutTime || 0;
                    cache.hit += metrics.CacheHits || 0;
                    cache.miss += metrics.CacheMisses || 0;
                    cache.avgHitRate += metrics.CacheHitPercentage || 0;
                    cache.nodeCount++;
                });
            }
        });

        // 캐시별 평균 계산 및 표시
        cacheMap.forEach(cache => {
            if (cache.nodeCount > 0) {
                cache.avgGetTime = Math.round(cache.avgGetTime / cache.nodeCount);
                cache.avgPutTime = Math.round(cache.avgPutTime / cache.nodeCount);
                cache.avgHitRate = Math.round(cache.avgHitRate / cache.nodeCount);
            }
            const cardId = `cache-${cache.name}-card`;
            if (!existingCards.has(cardId)) {
                const cacheCard = this.createCacheCard(cache);
                cacheCard.setAttribute('id', cardId);
                cacheListElement.appendChild(cacheCard);
            }
        });
    }

    /**
     * 캐시 카드 생성
     */
    createCacheCard(cache) {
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

    /**
     * 캐시 차트 데이터 업데이트
     */
    updateCacheData(cache, maxDataPoints) {
        const now = new Date().toLocaleTimeString();
        
        // 데이터 히스토리 초기화 (없는 경우)
        if (!this.dataHistory[cache.name]) {
            this.dataHistory[cache.name] = {
                timestamps: [],
                entries: [],
                gets: [],
                puts: [],
                removals: [],
                hits: [],
                misses: [],
                evictions: [],
                avgGetTime: [],
                avgPutTime: []
            };
        }

        const data = this.dataHistory[cache.name];
        
        // 새 데이터 추가
        data.timestamps.push(now);
        data.entries.push(cache.entries);
        data.gets.push(cache.operations.gets);
        data.puts.push(cache.operations.puts);
        data.removals.push(cache.operations.removals);
        data.hits.push(cache.hit);
        data.misses.push(cache.miss);
        data.evictions.push(cache.evictions);
        data.avgGetTime.push(cache.avgGetTime);
        data.avgPutTime.push(cache.avgPutTime);

        // 최근 데이터만 유지
        if (data.timestamps.length > maxDataPoints) {
            data.timestamps.shift();
            data.entries.shift();
            data.gets.shift();
            data.puts.shift();
            data.removals.shift();
            data.hits.shift();
            data.misses.shift();
            data.evictions.shift();
            data.avgGetTime.shift();
            data.avgPutTime.shift();
        }

        // 차트 업데이트
        const entriesChart = this.charts[`${cache.name}-entries`];
        const operationsChart = this.charts[`${cache.name}-operations`];
        const hitChart = this.charts[`${cache.name}-hit`];
        const timeChart = this.charts[`${cache.name}-time`];

        if (entriesChart) {
            entriesChart.data.labels = [...data.timestamps];
            entriesChart.data.datasets[0].data = [...data.entries];
            entriesChart.update();
        }

        if (operationsChart) {
            operationsChart.data.labels = [...data.timestamps];
            operationsChart.data.datasets[0].data = [...data.gets];
            operationsChart.data.datasets[1].data = [...data.puts];
            operationsChart.data.datasets[2].data = [...data.removals];
            operationsChart.update();
        }

        if (hitChart) {
            hitChart.data.labels = [...data.timestamps];
            hitChart.data.datasets[0].data = [...data.hits];
            hitChart.data.datasets[1].data = [...data.misses];
            hitChart.data.datasets[2].data = [...data.evictions];
            hitChart.update();
        }

        if (timeChart) {
            timeChart.data.labels = [...data.timestamps];
            timeChart.data.datasets[0].data = [...data.avgGetTime];
            timeChart.data.datasets[1].data = [...data.avgPutTime];
            timeChart.update();
        }
    }

} 