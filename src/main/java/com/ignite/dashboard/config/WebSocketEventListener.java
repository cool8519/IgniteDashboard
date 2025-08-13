package com.ignite.dashboard.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.web.socket.messaging.SessionSubscribeEvent;
import org.springframework.web.socket.messaging.SessionUnsubscribeEvent;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * WebSocket 이벤트 리스너
 * 클라이언트의 연결/해제 이벤트를 로깅합니다.
 */
@Component
public class WebSocketEventListener {

    private static final Logger logger = LoggerFactory.getLogger(WebSocketEventListener.class);
    private static final DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    
    private final AtomicInteger activeConnections = new AtomicInteger(0);

    /**
     * WebSocket 연결 이벤트 처리
     */
    @EventListener
    public void handleWebSocketConnectListener(SessionConnectedEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String sessionId = headerAccessor.getSessionId();
        String timestamp = LocalDateTime.now().format(formatter);
        
        int currentConnections = activeConnections.incrementAndGet();
        
        logger.info("=== WebSocket 클라이언트 연결됨 ===");
        logger.info("세션 ID: {}", sessionId);
        logger.info("연결 시간: {}", timestamp);
        logger.info("현재 활성 연결 수: {}", currentConnections);
        logger.info("=====================================");
    }

    /**
     * WebSocket 해제 이벤트 처리
     */
    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String sessionId = headerAccessor.getSessionId();
        String timestamp = LocalDateTime.now().format(formatter);
        
        int currentConnections = activeConnections.decrementAndGet();
        
        logger.info("=== WebSocket 클라이언트 연결 해제됨 ===");
        logger.info("세션 ID: {}", sessionId);
        logger.info("해제 시간: {}", timestamp);
        logger.info("현재 활성 연결 수: {}", currentConnections);
        logger.info("=========================================");
    }

    /**
     * WebSocket 구독 이벤트 처리
     */
    @EventListener
    public void handleWebSocketSubscribeListener(SessionSubscribeEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String sessionId = headerAccessor.getSessionId();
        String destination = headerAccessor.getDestination();
        String timestamp = LocalDateTime.now().format(formatter);
        
        logger.info("=== WebSocket 구독 이벤트 ===");
        logger.info("세션 ID: {}", sessionId);
        logger.info("구독 대상: {}", destination);
        logger.info("구독 시간: {}", timestamp);
        logger.info("=============================");
    }

    /**
     * WebSocket 구독 해제 이벤트 처리
     */
    @EventListener
    public void handleWebSocketUnsubscribeListener(SessionUnsubscribeEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String sessionId = headerAccessor.getSessionId();
        String destination = headerAccessor.getDestination();
        String timestamp = LocalDateTime.now().format(formatter);
        
        logger.info("=== WebSocket 구독 해제 이벤트 ===");
        logger.info("세션 ID: {}", sessionId);
        logger.info("구독 해제 대상: {}", destination);
        logger.info("구독 해제 시간: {}", timestamp);
        logger.info("================================");
    }

    /**
     * 현재 활성 연결 수 조회
     */
    public int getActiveConnections() {
        return activeConnections.get();
    }
} 