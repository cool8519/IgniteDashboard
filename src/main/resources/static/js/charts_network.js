/**
 * 네트워크 탭 차트 초기화 및 업데이트
 */
class NetworkCharts {
    constructor(configManager, uiManager) {
        this.configManager = configManager;
        this.uiManager = uiManager;
        this.charts = {};
        this.dataHistory = {};
        this.initialized = false;
    }

    // 카드별 차트 초기화
    initAllCharts() {
        console.log('=== 네트워크 차트 초기화 시작 ===');
        
        // 이미 초기화되었는지 확인
        if (this.initialized) {
            console.log('이미 초기화됨 - 스킵');
            return;
        }
        
        try {
            this.initQueueCharts();
            this.initDiscoveryCharts();
            this.initCommunicationCharts();
            this.initialized = true;
            console.log('=== 네트워크 차트 초기화 완료 ===');
        } catch (error) {
            console.error('네트워크 차트 초기화 실패:', error);
        }
    }

    // Queue 카드 차트
    initQueueCharts() {
        console.log('Queue 차트 초기화 시작');
        if (!this.charts.queueOutbound) {
            this.charts.queueOutbound = this._createLineChart('queue-outbound-msg-chart', 'Outbound Message Queue');
        }
        if (!this.charts.queueWorker) {
            this.charts.queueWorker = this._createLineChart('queue-worker-msg-chart', 'Message Worker Queue');
        }
        console.log('Queue 차트 초기화 완료');
    }

    // Discovery 카드 차트
    initDiscoveryCharts() {
        console.log('Discovery 차트 초기화 시작');
        if (!this.charts.discoveryProcessed) {
            this.charts.discoveryProcessed = this._createLineChart('discovery-processed-msg-chart', 'Processed Message');
        }
        if (!this.charts.discoveryReceived) {
            this.charts.discoveryReceived = this._createLineChart('discovery-received-msg-chart', 'Received Message');
        }
        console.log('Discovery 차트 초기화 완료');
    }

    // Communication 카드 차트
    initCommunicationCharts() {
        console.log('Communication 차트 초기화 시작');
        if (!this.charts.commSentMsg) {
            this.charts.commSentMsg = this._createLineChart('comm-sent-msg-chart', 'Sent Message');
        }
        if (!this.charts.commReceivedMsg) {
            this.charts.commReceivedMsg = this._createLineChart('comm-received-msg-chart', 'Received Message');
        }
        if (!this.charts.commSentBytes) {
            this.charts.commSentBytes = this._createLineChart('comm-sent-bytes-chart', 'Sent Bytes');
        }
        if (!this.charts.commReceivedBytes) {
            this.charts.commReceivedBytes = this._createLineChart('comm-received-bytes-chart', 'Received Bytes');
        }
        console.log('Communication 차트 초기화 완료');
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

    // 네트워크 차트 데이터 업데이트 (metrics.nodes)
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
        console.log(`네트워크 차트 업데이트: ${nodes.length}개 노드, 시간: ${now}`);
        
        // 연결된 노드만 필터링
        const connectedNodes = nodes.filter(node => node.connected);
        
        if (connectedNodes.length === 0) {
            console.log('연결된 노드가 없습니다');
            // 연결된 노드가 없어도 차트는 업데이트 (0값으로)
            this._updateChartsWithNoData(now);
            return;
        }
        
        // 1. Queue 카드 업데이트
        this._updateQueueCharts(connectedNodes, now);
        
        // 2. Discovery 카드 업데이트
        this._updateDiscoveryCharts(connectedNodes, now);
        
        // 3. Communication 카드 업데이트
        this._updateCommunicationCharts(connectedNodes, now);
    }

    // 연결된 노드가 없을 때 차트 업데이트
    _updateChartsWithNoData(timestamp) {
        const emptyData = [{
            nodeName: 'No Data',
            networkMetrics: {
                communication: {
                    OutboundMessagesQueueSize: 0,
                    MessageWorkerQueueSize: 0,
                    SentMessagesCount: 0,
                    ReceivedMessagesCount: 0,
                    SentBytesCount: 0,
                    ReceivedBytesCount: 0
                },
                discovery: {
                    ProcessedMessages: 0,
                    ReceivedMessages: 0
                }
            }
        }];
        
        this._updateQueueCharts(emptyData, timestamp);
        this._updateDiscoveryCharts(emptyData, timestamp);
        this._updateCommunicationCharts(emptyData, timestamp);
    }

    // Queue 차트 업데이트
    _updateQueueCharts(nodes, timestamp) {
        if (this.charts.queueOutbound) {
            this._updateChartWithNodeData(
                this.charts.queueOutbound, 
                'queue-outbound-msg-chart',
                nodes, 
                timestamp, 
                node => node.networkMetrics?.communication?.OutboundMessagesQueueSize || 0
            );
        }
        
        if (this.charts.queueWorker) {
            this._updateChartWithNodeData(
                this.charts.queueWorker, 
                'queue-worker-msg-chart',
                nodes, 
                timestamp, 
                node => node.networkMetrics?.communication?.MessageWorkerQueueSize || 0
            );
        }
    }

    // Discovery 차트 업데이트
    _updateDiscoveryCharts(nodes, timestamp) {
        if (this.charts.discoveryProcessed) {
            this._updateChartWithNodeData(
                this.charts.discoveryProcessed, 
                'discovery-processed-msg-chart',
                nodes, 
                timestamp, 
                node => node.networkMetrics?.discovery?.TotalProcessedMessages || 0
            );
        }
        
        if (this.charts.discoveryReceived) {
            this._updateChartWithNodeData(
                this.charts.discoveryReceived, 
                'discovery-received-msg-chart',
                nodes, 
                timestamp, 
                node => node.networkMetrics?.discovery?.TotalReceivedMessages || 0
            );
        }
    }

    // Communication 차트 업데이트
    _updateCommunicationCharts(nodes, timestamp) {
        if (this.charts.commSentMsg) {
            this._updateChartWithNodeData(
                this.charts.commSentMsg, 
                'comm-sent-msg-chart',
                nodes, 
                timestamp, 
                node => node.networkMetrics?.communication?.SentMessagesCount || 0
            );
        }
        
        if (this.charts.commReceivedMsg) {
            this._updateChartWithNodeData(
                this.charts.commReceivedMsg, 
                'comm-received-msg-chart',
                nodes, 
                timestamp, 
                node => node.networkMetrics?.communication?.ReceivedMessagesCount || 0
            );
        }
        
        if (this.charts.commSentBytes) {
            this._updateChartWithNodeData(
                this.charts.commSentBytes, 
                'comm-sent-bytes-chart',
                nodes, 
                timestamp, 
                node => node.networkMetrics?.communication?.SentBytesCount || 0
            );
        }
        
        if (this.charts.commReceivedBytes) {
            this._updateChartWithNodeData(
                this.charts.commReceivedBytes, 
                'comm-received-bytes-chart',
                nodes, 
                timestamp, 
                node => node.networkMetrics?.communication?.ReceivedBytesCount || 0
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