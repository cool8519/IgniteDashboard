/**
 * 노드 탭 차트 초기화 및 업데이트
 */
class ClusterCharts {
    constructor(configManager, uiManager) {
        this.configManager = configManager;
        this.uiManager = uiManager;
        this.charts = {};
        this.dataHistory = {};
        this.initialized = false;
    }

    // 카드별 차트 초기화
    initAllCharts() {
        console.log('=== 클러스터 차트 초기화 시작 ===');
        
        // 이미 초기화되었는지 확인
        if (this.initialized) {
            console.log('이미 초기화됨 - 스킵');
            return;
        }
        
        try {
            this.initStatusCharts();
            this.initialized = true;
            console.log('=== 클러스터 차트 초기화 완료 ===');
        } catch (error) {
            console.error('클러스터 차트 초기화 실패:', error);
        }
    }

    // Status 카드 차트
    initStatusCharts() {
        console.log('Status 차트 초기화 시작');  
        if (!this.charts.statusTopology) {
            this.charts.statusTopology = this._createLineChart('status-topology-chart', 'Topology');
        }
        if (!this.charts.statusNode) {
            this.charts.statusNode = this._createDoughnutChart('status-node-chart', 'Node');
        }
        if (!this.charts.statusBusytime) {
            this.charts.statusBusytime = this._createLineChart('status-busytime-chart', 'BusyTime');
        }
        console.log('Status 차트 초기화 완료');
    }


    // 공통 차트 생성 함수 (노드 상태 분포 도넛 차트)
    _createDoughnutChart(canvasId, title) {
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
                type: 'doughnut',
                data: {
                    labels: ['온라인', '오프라인'],
                    datasets: [{
                        data: [0, 0],
                        backgroundColor: ['#28a745', '#dc3545']
                    }]
                },
                options: {
                    responsive: true,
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
                            position: 'top'
                        }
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

    // 노드 차트 데이터 업데이트 (metrics)
    updateAllCharts(metrics) {
        const nodes = metrics.nodes;

        if (!this.initialized) {
            console.log('차트가 초기화되지 않음 - 초기화 시도');
            this.initAllCharts();
        }
        
        if (!nodes || nodes.length === 0) {
            console.log('업데이트할 노드 데이터가 없습니다');
            return;
        }
        
        const now = new Date().toLocaleTimeString();
        console.log(`노드 차트 업데이트: ${nodes.length}개 노드, 시간: ${now}`);
        
        // 연결된 노드만 필터링
        const connectedNodes = nodes.filter(node => node.connected);
        
        if (connectedNodes.length === 0) {
            console.log('연결된 노드가 없습니다');
            // 연결된 노드가 없어도 차트는 업데이트 (0값으로)
            this._updateChartsWithNoData(now);
            return;
        }
        
        this._updateStatusCharts(metrics, now);
    }

    // 연결된 노드가 없을 때 차트 업데이트
    _updateChartsWithNoData(timestamp) {
        const emptyData = {
            nodes: [],
            totalNodes: 0,
            activeNodes: 0
        };

        this._updateStatusCharts(emptyData, timestamp);
    }

    // Status 차트 업데이트
    _updateStatusCharts(metrics, timestamp) {
        if (this.charts.statusTopology) {
            this._updateChartWithNodeData(
                this.charts.statusTopology, 
                'status-topology-chart', 
                metrics.nodes, 
                timestamp,
                node => node.topologyVersion
            );
        }
        if (this.charts.statusNode) {
            const onlineNodes = metrics.nodes.filter(node => node.connected).length;
            const offlineNodes = metrics.totalNodes - onlineNodes;
            if (this.charts.statusNode) {
                this.charts.statusNode.data.datasets[0].data = [onlineNodes, offlineNodes];
                if (!this.uiManager.isPaused()) {
                    this.charts.statusNode.update();
                    console.log(`차트 업데이트 성공: status-node-chart, 데이터셋: ${this.charts.statusNode.data.datasets.length}개`);
                }
            }
        }
        if (this.charts.statusBusytime) {
            this._updateChartWithData(
                this.charts.statusBusytime, 
                'status-busytime-chart', 
                metrics, 
                timestamp, 
                [metrics.nodes && metrics.nodes.length > 0 ? metrics.nodes[0].busyTimePercentage * 100 : 0],
                ['BusyTime(%)']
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