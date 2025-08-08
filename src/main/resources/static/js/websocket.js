/**
 * WebSocket 연결 관리 클래스
 */
class WebSocketManager {
    constructor() {
        this.stompClient = null;
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 5000;
    }

    /**
     * WebSocket 연결
     */
    connect(onMessageCallback, onStatusChangeCallback) {
        const socket = new SockJS('/ws');
        this.stompClient = Stomp.over(socket);
        
        this.stompClient.connect({}, (frame) => {
            console.log('WebSocket 연결됨: ' + frame);
            this.isConnected = true;
            this.reconnectAttempts = 0;
            
            if (onStatusChangeCallback) {
                onStatusChangeCallback(true);
            }
            
            // 메트릭 구독
            this.stompClient.subscribe('/topic/metrics', (message) => {
                const metrics = JSON.parse(message.body);
                if (onMessageCallback) {
                    onMessageCallback(metrics);
                }
            });
        }, (error) => {
            console.error('WebSocket 연결 실패:', error);
            this.isConnected = false;
            
            if (onStatusChangeCallback) {
                onStatusChangeCallback(false);
            }
            
            // 재연결 시도
            this.attemptReconnect(onMessageCallback, onStatusChangeCallback);
        });
    }

    /**
     * 재연결 시도
     */
    attemptReconnect(onMessageCallback, onStatusChangeCallback) {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            console.log(`재연결 시도 ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);
            
            setTimeout(() => {
                this.connect(onMessageCallback, onStatusChangeCallback);
            }, this.reconnectDelay);
        } else {
            console.error('최대 재연결 시도 횟수 초과');
        }
    }

    /**
     * 연결 상태 확인
     */
    isConnected() {
        return this.isConnected;
    }

    /**
     * 연결 해제
     */
    disconnect() {
        if (this.stompClient) {
            this.stompClient.disconnect();
            this.isConnected = false;
        }
    }

    /**
     * 메시지 전송
     */
    sendMessage(destination, message) {
        if (this.stompClient && this.isConnected) {
            this.stompClient.send(destination, {}, JSON.stringify(message));
        }
    }
} 