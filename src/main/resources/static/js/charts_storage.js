/**
 * 스토리지 탭 차트 초기화 및 업데이트
 */
class StorageCharts {
    constructor(configManager, uiManager) {
        this.configManager = configManager;
        this.uiManager = uiManager;
        this.charts_persistence = {};
        this.charts_dataregion = {}; // { cacheName: { entries, operations, hit, time } }
        this.dataHistory = {};
        this.initialized = false;
    }

    /**
     * 데이터 리전 목록 조회
     */
    getDataRegionNames() {
        return Object.keys(this.charts_dataregion);
    }

    /**
     * 특정 데이터 리전이 존재하는지 확인
     */
    hasDataRegion(dataRegionName) {
        return this.charts_dataregion.hasOwnProperty(dataRegionName) && this.charts_dataregion[dataRegionName];
    }

    /**
     * 데이터 리전 개수 조회
     */
    getDataRegionCount() {
        return Object.keys(this.charts_dataregion).length;
    }

    // 카드별 차트 초기화
    initAllCharts() {
        console.log('=== 스토리지 차트 초기화 시작 ===');
        
        // 이미 초기화되었는지 확인
        if (this.initialized) {
            console.log('이미 초기화됨 - 스킵');
            return;
        }
        
        try {
            this.initPersistentStoreCharts();
            this.initialized = true;
            console.log('=== 스토리지 차트 초기화 완료 ===');
        } catch (error) {
            console.error('스토리지 차트 초기화 실패:', error);
        }
    }

    // Persistent Store 카드 차트
    initPersistentStoreCharts() {
        console.log('Persistent Store 차트 초기화 시작');  
        if (!this.charts_persistence.totalAllocated) {
            this.charts_persistence.totalAllocated = this._createLineChart('persistence-total-allocated-chart', 'Total Allocated Bytes');
        }
        if (!this.charts_persistence.walWritingRate) {
            this.charts_persistence.walWritingRate = this._createLineChart('persistence-walwriting-rate-chart', 'WAL Writing Rate(Bytes/s)');
        }
        if (!this.charts_persistence.offheapUsed) {
            this.charts_persistence.offheapUsed = this._createLineChart('persistence-offheap-used-chart', 'Off-heap Bytes');
        }
        console.log('Persistent Store 차트 초기화 완료');
    }

    /**
     * 데이터 리전 차트 초기화
     */
    initDataRegionCharts(dataRegion) {
        // UI 스토리지 카드 생성
        this._initDataRegionCard(dataRegion);

        const dataRegionName = dataRegion.name;
        const chartContainer = document.getElementById(`dataregion-${dataRegionName}-charts`);
        if (!chartContainer) {
            console.warn(`데이터 리전 차트 컨테이너를 찾을 수 없음: dataregion-${dataRegionName}-charts`);
            return;
        }

        // 차트 컨테이너에 차트가 없을 때만 DOM 생성
        if (!document.getElementById(`dataregion-${dataRegionName}-allocated-size-chart`)) {
            chartContainer.innerHTML = `
                <div class="col-6">
                    <div class="chart-wrapper cache-chart-container">
                        <canvas id="dataregion-${dataRegionName}-allocated-size-chart"></canvas>
                    </div>
                </div>
                <div class="col-6">
                    <div class="chart-wrapper cache-chart-container">
                        <canvas id="dataregion-${dataRegionName}-offheap-size-chart"></canvas>
                    </div>
                </div>
            `;
        }

        if (!this.charts_dataregion[dataRegionName]) {
            this.charts_dataregion[dataRegionName] = {};
        }

        console.log(`${dataRegionName} 데이터 리전 차트 초기화 시작`);
        if (!this.charts_dataregion[dataRegionName].allocatedSize) {
            this.charts_dataregion[dataRegionName].allocatedSize = this._createLineChart(`dataregion-${dataRegionName}-allocated-size-chart`, 'Allocated Bytes');
        }
        if (!this.charts_dataregion[dataRegionName].offheapSize) {
            this.charts_dataregion[dataRegionName].offheapSize = this._createLineChart(`dataregion-${dataRegionName}-offheap-size-chart`, 'Off-heap Bytes');
        }
        console.log(`${dataRegionName} 데이터 리전 차트 초기화 완료`);
    }

    /**
     * 데이터 리전 카드 초기화
     */
    _initDataRegionCard(dataRegion) {
        const dataRegionListElement = document.getElementById('dataRegionList');
        if (!dataRegionListElement) return;

        // 기존에 없는 데이터 리전만 추가
        const existingCards = new Map();
        Array.from(dataRegionListElement.children).forEach(card => {
            const id = card.getAttribute('id');
            if (id) existingCards.set(id, card);
        });

        const cardId = `dataregion-${dataRegion.name}-card`;
        if (!existingCards.has(cardId)) {
            const dataRegionCard = this._createDataRegionCard(dataRegion);
            dataRegionCard.setAttribute('id', cardId);
            dataRegionListElement.appendChild(dataRegionCard);
        }
    }

    /**
     * 데이터 리전 카드 생성
     */
    _createDataRegionCard(dataRegion) {
        const card = document.createElement('div');
        card.className = 'card cache-metric-card mb-3';
        
        card.innerHTML = `
            <div class="card-header">
                <div class="card-header-content">
                    <span class="card-header-title"><i class="fas fa-cube"></i> ${dataRegion.name}</span>
                </div>
            </div>
            <div id="dataregion-${dataRegion.name}-charts" class="row">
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
    
    // 스토리지 차트 데이터 업데이트 (metrics.nodes)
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
        console.log(`스토리지 차트 업데이트: ${nodes.length}개 노드, 시간: ${now}`);
        
        // 연결된 노드만 필터링
        const connectedNodes = nodes.filter(node => node.connected);
        
        if (connectedNodes.length === 0) {
            console.log('연결된 노드가 없습니다');
            // 연결된 노드가 없어도 차트는 업데이트 (0값으로)
            this._updateChartsWithNoData(now);
            return;
        }

        // Persistent Store 데이터 수집
        const isValidPersistentStoreData = nodes.every(node => {
            const persistentStoreData = node.storageMetrics.persistentStore;
            if (persistentStoreData.TotalAllocatedSize !== null && persistentStoreData.WalWritingRate !== null && persistentStoreData.OffheapUsedSize !== null) {
                return true;
            }
            return false;
        });

        if (isValidPersistentStoreData) {
            this._updatePersistentStoreCharts(nodes, now);
        } else {
            console.log('Persistent Store 데이터가 유효하지 않습니다');
        }

        // 데이터 리전별 데이터 수집
        const dataRegionMap = this._collectDataRegionData(connectedNodes);

        dataRegionMap.forEach(dataRegion => {
            const dataRegionName = this.removeQuotes(dataRegion.name);
            if (!this.hasDataRegion(dataRegionName)) {
                this.initDataRegionCharts(dataRegion);
            }
            this._updateDataRegionCharts(dataRegion, now);
        });        
    }

    /**
     * 연결된 노드가 없을 때 차트 업데이트 (0값으로)
     */
    _updateChartsWithNoData(now) {
        // 초기화된 모든 데이터 리전에 대해 0값으로 업데이트
        Object.keys(this.charts_dataregion).forEach(dataRegionName => {
            const emptyData = {
                name: dataRegionName,
                totalAllocated: 0,
                physicalMemory: 0,
                offheapUsed: 0,
                offheap: 0
            };
            this._updateDataRegionCharts(emptyData, now);
        });
    }
    
    // Persistent Store 차트 업데이트
    _updatePersistentStoreCharts(nodes, now) {
        // 스토리지 카드 표시
        document.getElementById('storagePersistentStore').style.display = 'block';

        if (this.charts_persistence.totalAllocated) {
            this._updateChartWithNodeData(
                this.charts_persistence.totalAllocated, 
                'persistence-total-allocated-chart', 
                nodes, 
                now, 
                node => node.storageMetrics.persistentStore.TotalAllocatedSize || 0
            );
        }
        if (this.charts_persistence.walWritingRate) {
            this._updateChartWithNodeData(
                this.charts_persistence.walWritingRate, 
                'persistence-walwriting-rate-chart', 
                nodes, 
                now, 
                node => node.storageMetrics.persistentStore.WalWritingRate || 0
            );
        }
        if (this.charts_persistence.offheapUsed) {
            this._updateChartWithNodeData(
                this.charts_persistence.offheapUsed, 
                'persistence-offheap-used-chart', 
                nodes, 
                now, 
                node => node.storageMetrics.persistentStore.OffheapUsedSize || 0
            );
        }
    }

    /**
     * 데이터 리전 데이터 수집
     */
    _collectDataRegionData(nodes) {
        const dataRegionMap = new Map();
        
        nodes.forEach(node => {
            if (node.connected && node.storageMetrics) {
                Object.entries(node.storageMetrics.dataRegion).forEach(([dataRegionName_org, metrics]) => {
                    const dataRegionName = this.removeQuotes(dataRegionName_org);
                    if (!dataRegionMap.has(dataRegionName)) {
                        dataRegionMap.set(dataRegionName, this._createEmptyDataRegionData(dataRegionName));
                    }                    
                    const dataRegion = dataRegionMap.get(dataRegionName);
                    this._aggregateDataRegionMetrics(dataRegion, metrics);
                });
            }
        });

        return dataRegionMap;
    }

    removeQuotes(str) {
        if (str.startsWith('"') && str.endsWith('"')) {
            return str.slice(1, -1);
        } else {
            return str;
        }
    }

    /**
     * 데이터 리전 메트릭 집계
     */
    _aggregateDataRegionMetrics(dataRegion, metrics) {
        dataRegion.totalAllocated += (metrics.TotalAllocatedSize > 0) ? metrics.TotalAllocatedSize : 0;
        dataRegion.physicalMemory += (metrics.PhysicalMemorySize > 0) ? metrics.PhysicalMemorySize : 0;
        dataRegion.offheapUsed += (metrics.OffheapUsedSize > 0) ? metrics.OffheapUsedSize : 0;
        dataRegion.offheap += (metrics.OffHeapSize > 0) ? metrics.OffHeapSize : 0;
        dataRegion.nodeCount++;
    }

    /**
     * 빈 데이터 리전 데이터 구조 생성
     */
    _createEmptyDataRegionData(dataRegionName) {
        return {
            name: dataRegionName,
            totalAllocated: 0,
            physicalMemory: 0,
            offheapUsed: 0,
            offheap: 0,
            nodeCount: 0
        };
    }

    /**
     * 데이터 리전 차트 데이터 업데이트
     */
    _updateDataRegionCharts(dataRegion, timestamp) {
        const dataRegionName = dataRegion.name;

        if (this.charts_dataregion[dataRegionName].allocatedSize) {
            this._updateChartWithData(
                this.charts_dataregion[dataRegionName].allocatedSize, 
                `dataregion-${dataRegionName}-allocated-size-chart`, 
                dataRegion, 
                timestamp, 
                [dataRegion.totalAllocated, dataRegion.physicalMemory],
                ['Total Allocated', 'Physical Memory']
            );
        }
        if (this.charts_dataregion[dataRegionName].offheapSize) {
            this._updateChartWithData(
                this.charts_dataregion[dataRegionName].offheapSize, 
                `dataregion-${dataRegionName}-offheap-size-chart`, 
                dataRegion, 
                timestamp, 
                [dataRegion.offheap, dataRegion.offheapUsed],
                ['Total', 'Used']
            );
        }
    }

    // 차트 데이터 업데이트 헬퍼 함수
    _updateChartWithNodeData(chart, chartId, nodes, timestamp, valueFn) {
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
        
        // 노드별 데이터 업데이트
        nodes.forEach(node => {
            const nodeName = node.nodeName || `Node-${node.nodeId}` || 'Unknown';
            const value = valueFn(node);
            
            if (!history.datasets[nodeName]) {
                history.datasets[nodeName] = [];
            }
            
            history.datasets[nodeName].push(value);
        });
        
        // 최대 데이터 포인트 유지
        if (history.labels.length > this.configManager.getMaxDataPoints()) {
            history.labels.shift();
            Object.keys(history.datasets).forEach(nodeName => {
                if (history.datasets[nodeName].length > this.configManager.getMaxDataPoints()) {
                    history.datasets[nodeName].shift();
                }
            });
        }
        
        // 차트 데이터 업데이트
        chart.data.labels = [...history.labels];
        chart.data.datasets = [];
        
        Object.keys(history.datasets).forEach((nodeName, index) => {
            chart.data.datasets.push({
                label: `${nodeName}`,
                data: [...history.datasets[nodeName]],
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

        this.charts_persistence.totalAllocated.data.labels = [];
        this.charts_persistence.totalAllocated.data.datasets = [];
        this.charts_persistence.totalAllocated.update('none');

        this.charts_persistence.walWritingRate.data.labels = [];
        this.charts_persistence.walWritingRate.data.datasets = [];
        this.charts_persistence.walWritingRate.update('none');

        this.charts_persistence.offheapUsed.data.labels = [];
        this.charts_persistence.offheapUsed.data.datasets = [];
        this.charts_persistence.offheapUsed.update('none');

        Object.keys(this.charts_dataregion).forEach(dataRegion => {
            const chart = this.charts_dataregion[dataRegion];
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