package com.ignite.dashboard.controller;

import com.ignite.dashboard.model.ClusterMetrics;
import com.ignite.dashboard.model.NodeMetrics;
import com.ignite.dashboard.config.IgniteProperties;
import com.ignite.dashboard.service.IgniteMetricsService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * 메트릭 REST API 컨트롤러
 */
@RestController
@RequestMapping("/api/metrics")
@CrossOrigin(origins = "*")
public class MetricsController {

    private static final Logger logger = LoggerFactory.getLogger(MetricsController.class);

    @Autowired
    private IgniteMetricsService igniteMetricsService;

    @Autowired
    private com.ignite.dashboard.config.IgniteProperties igniteProperties;

    /**
     * 현재 클러스터 메트릭 조회
     */
    @GetMapping("/cluster")
    public ResponseEntity<ClusterMetrics> getClusterMetrics() {
        try {
            ClusterMetrics metrics = igniteMetricsService.collectClusterMetrics();
            return ResponseEntity.ok(metrics);
        } catch (Exception e) {
            logger.error("클러스터 메트릭 조회 실패: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * 특정 노드 메트릭 조회
     */
    @GetMapping("/node/{nodeName}")
    public ResponseEntity<?> getNodeMetrics(@PathVariable String nodeName) {
        try {
            // 노드 찾기
            IgniteProperties.ClusterNode node = igniteProperties.getClusterNodes().stream()
                    .filter(n -> n.getName().equals(nodeName))
                    .findFirst()
                    .orElse(null);

            if (node == null) {
                return ResponseEntity.notFound().build();
            }

            NodeMetrics metrics = igniteMetricsService.collectNodeMetrics(node);
            return ResponseEntity.ok(metrics);
        } catch (Exception e) {
            logger.error("노드 {} 메트릭 조회 실패: {}", nodeName, e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * 헬스 체크
     */
    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("OK");
    }

    /**
     * 설정 정보 조회
     */
    @GetMapping("/config")
    public ResponseEntity<Map<String, Object>> getConfig() {
        try {
            Map<String, Object> config = new HashMap<>();
            config.put("pollInterval", igniteProperties.getPollInterval());
            config.put("clusterNodes", igniteProperties.getClusterNodes());
            return ResponseEntity.ok(config);
        } catch (Exception e) {
            logger.error("설정 정보 조회 실패: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }
    
    /**
     * 애플리케이션 정보 조회
     */
    @GetMapping("/info")
    public ResponseEntity<Map<String, Object>> getAppInfo() {
        try {
            Map<String, Object> info = new HashMap<>();
            info.put("version", "1.0.0");
            info.put("name", "Apache Ignite Monitoring Dashboard");
            info.put("description", "JMX 기반 실시간 모니터링 대시보드");
            info.put("startTime", System.currentTimeMillis());
            info.put("javaVersion", System.getProperty("java.version"));
            info.put("springVersion", org.springframework.core.SpringVersion.getVersion());
            return ResponseEntity.ok(info);
        } catch (Exception e) {
            logger.error("애플리케이션 정보 조회 실패: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }
} 