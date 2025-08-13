package com.ignite.dashboard.scheduler;

import com.ignite.dashboard.config.IgniteProperties;
import com.ignite.dashboard.config.WebSocketEventListener;
import com.ignite.dashboard.model.ClusterMetrics;
import com.ignite.dashboard.service.IgniteMetricsService;

import java.net.InetAddress;
import java.util.HashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.MessageHeaders;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 메트릭 수집 스케줄러
 */
@Component
public class MetricsScheduler {

    private static final Logger logger = LoggerFactory.getLogger(MetricsScheduler.class);

    @Autowired
    private IgniteMetricsService igniteMetricsService;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @SuppressWarnings("unused")
    @Autowired
    private IgniteProperties igniteProperties;

    @Autowired
    private WebSocketEventListener webSocketEventListener;

    private boolean initialized = false;

    /**
     * 설정된 간격으로 메트릭 수집 및 WebSocket 전송
     */
    @Scheduled(fixedDelayString = "#{@igniteProperties.pollInterval * 1000}")
    public void collectAndSendMetrics() {
        if(!initialized) {
            try {
                logger.debug("메트릭 수집 초기화 대기 중");
                Thread.sleep(3000);
            } catch (InterruptedException e) {
                logger.debug("메트릭 수집 초기화 대기 중 예외 발생");
            }
            initialized = true;
        }

        long startTime = System.currentTimeMillis();
        logger.info("=== 메트릭 수집 및 전송 시작 ===");
        
        try {
            logger.debug("클러스터 메트릭 수집 시작");
            ClusterMetrics clusterMetrics = igniteMetricsService.collectClusterMetrics();
            
            long collectionTime = System.currentTimeMillis() - startTime;
            logger.info("메트릭 수집 완료 - 소요시간: {}ms, 전체노드: {}, 활성노드: {}", 
                    collectionTime, clusterMetrics.getTotalNodes(), clusterMetrics.getActiveNodes());
            
            // WebSocket을 통해 실시간 전송
            logger.debug("WebSocket 메트릭 전송 시작");
            Map<String, Object> headers = new HashMap<>();
            headers.put("server", InetAddress.getLocalHost().getHostAddress());
            MessageHeaders messageHeaders = new MessageHeaders(headers);
            messagingTemplate.convertAndSend("/topic/metrics", clusterMetrics, messageHeaders);
            
            long totalTime = System.currentTimeMillis() - startTime;
            int currentConnections = webSocketEventListener.getActiveConnections();
            logger.info("=== 메트릭 수집 및 전송 완료 - 총 소요시간: {}ms, 활성 연결: {}개 ===", totalTime, currentConnections);
            
        } catch (Exception e) {
            long errorTime = System.currentTimeMillis() - startTime;
            logger.error("메트릭 수집/전송 실패 - 소요시간: {}ms - {}", errorTime, e.getMessage(), e);
        }
    }

    /**
     * 애플리케이션 종료 시 연결 정리
     */
    public void cleanup() {
        logger.info("=== 애플리케이션 종료 - 연결 정리 시작 ===");
        try {
            igniteMetricsService.cleanupConnections();
            logger.info("JMX 연결 정리 완료");
        } catch (Exception e) {
            logger.error("연결 정리 실패: {}", e.getMessage(), e);
        }
        logger.info("=== 연결 정리 완료 ===");
    }
} 