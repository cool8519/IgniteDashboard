package com.ignite.dashboard.service;

import com.ignite.dashboard.config.IgniteProperties;
import com.ignite.dashboard.model.ClusterMetrics;
import com.ignite.dashboard.model.NodeMetrics;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import javax.management.MBeanServerConnection;
import javax.management.ObjectName;
import javax.management.openmbean.CompositeData;
import javax.management.openmbean.CompositeType;
import javax.management.openmbean.TabularData;

import java.io.IOException;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/**
 * Ignite 메트릭 수집 서비스
 */
@Service
public class IgniteMetricsService {

    private static final Logger logger = LoggerFactory.getLogger(IgniteMetricsService.class);

    @Autowired
    private JmxConnectionService jmxConnectionService;

    @Autowired
    private IgniteProperties igniteProperties;

    // 연결 상태 캐시
    private final Map<String, MBeanServerConnection> connections = new ConcurrentHashMap<>();

    /**
     * 노드 연결 가져오기
     */
    private MBeanServerConnection getConnection(IgniteProperties.ClusterNode node) {
        String nodeKey = node.getName();
        
        // 기존 연결 확인
        MBeanServerConnection existingConnection = connections.get(nodeKey);
        if (existingConnection != null) {
            try {
                // 연결 상태 확인
                existingConnection.getMBeanCount();
                logger.debug("노드 {} 기존 연결 재사용", nodeKey);
                return existingConnection;
            } catch (Exception e) {
                logger.warn("노드 {} 기존 연결 실패, 재연결 시도: {}", nodeKey, e.getMessage());
                connections.remove(nodeKey);
            }
        }

        // 새 연결 생성
        MBeanServerConnection newConnection = null;
        if(System.getProperty("ignite.pid") != null) {
            node.setPid(Integer.parseInt(System.getProperty("ignite.pid")));
        }

        // 1. PID 기반 연결 시도
        if (node.getPid() != null) {
            try {
                logger.info("노드 {} PID 기반 연결 시도: {}", nodeKey, node.getPid());
                newConnection = jmxConnectionService.connectByPid(node.getPid());
            } catch (IOException e) {
                logger.warn("노드 {} PID {} 연결 실패, 원격 연결 시도: {}", nodeKey, node.getPid(), e.getMessage());
            }
        }

        // 2. PID 연결 실패 시 또는 PID 정보가 없을 경우 원격 연결 시도
        if (newConnection == null) {
            try {
                logger.info("노드 {} 원격 연결 시도: {}:{}", nodeKey, node.getHost(), node.getPort());
                newConnection = jmxConnectionService.connectByRemote(node.getHost(), node.getPort());
            } catch (IOException e) {
                logger.error("노드 {} 원격 연결 실패: {}", nodeKey, e.getMessage());
                return null;
            }
        }
        
        if (newConnection != null) {
            connections.put(nodeKey, newConnection);
            logger.info("노드 {} 연결 성공", nodeKey);
        }

        return newConnection;
    }
    
    /**
     * 연결 정리
     */
    public void cleanupConnections() {
        logger.info("JMX 연결 정리 시작");
        connections.clear();
        logger.info("JMX 연결 정리 완료");
    }

    /**
     * 전체 클러스터 메트릭 수집
     */
    public ClusterMetrics collectClusterMetrics() {
        logger.info("=== 클러스터 메트릭 수집 시작 ===");
        ClusterMetrics clusterMetrics = new ClusterMetrics();
        List<NodeMetrics> nodeMetricsList = new ArrayList<>();

        for (IgniteProperties.ClusterNode node : igniteProperties.getClusterNodes()) {
            logger.info("노드 {} 메트릭 수집 시작", node.getName());
            try {
                NodeMetrics nodeMetrics = collectNodeMetrics(node);
                if (nodeMetrics != null) {
                    nodeMetricsList.add(nodeMetrics);
                    logger.info("노드 {} 메트릭 수집 완료 - 연결상태: {}", node.getName(), nodeMetrics.isConnected());
                }
            } catch (Exception e) {
                logger.error("노드 {} 메트릭 수집 실패: {}", node.getName(), e.getMessage());
                // 실패한 노드 정보도 포함
                NodeMetrics failedNode = new NodeMetrics();
                failedNode.setNodeName(node.getName());
                failedNode.setConnected(false);
                failedNode.setErrorMessage(e.getMessage());
                nodeMetricsList.add(failedNode);
            }
        }

        clusterMetrics.setNodes(nodeMetricsList);
        clusterMetrics.setTimestamp(System.currentTimeMillis());
        clusterMetrics.setTotalNodes(nodeMetricsList.size());
        clusterMetrics.setActiveNodes((int) nodeMetricsList.stream().filter(NodeMetrics::isConnected).count());

        logger.info("=== 클러스터 메트릭 수집 완료 - 전체: {} 노드, 활성: {} 노드 ===", 
                clusterMetrics.getTotalNodes(), clusterMetrics.getActiveNodes());
        
        return clusterMetrics;
    }

    /**
     * 단일 노드 메트릭 수집
     */
    public NodeMetrics collectNodeMetrics(IgniteProperties.ClusterNode node) throws IOException {
        logger.debug("노드 {} 메트릭 수집 시작", node.getName());
        NodeMetrics metrics = new NodeMetrics();
        metrics.setNodeName(node.getName());
        metrics.setTimestamp(System.currentTimeMillis());

        MBeanServerConnection connection = getConnection(node);
        if (connection == null) {
            logger.warn("노드 {} 연결 실패", node.getName());
            metrics.setConnected(false);
            return metrics;
        }

        metrics.setConnected(true);
        logger.debug("노드 {} JMX 연결 성공", node.getName());

        try {
            // 1. 클러스터 메트릭
            logger.debug("노드 {} - 클러스터 메트릭 수집 시작", node.getName());
            collectClusterMetrics(connection, metrics);
            
            // 2. 캐시 메트릭
            logger.debug("노드 {} - 캐시 메트릭 수집 시작", node.getName());
            collectCacheMetrics(connection, metrics);
            
            // 3. 스토리지 메트릭
            logger.debug("노드 {} - 스토리지 메트릭 수집 시작", node.getName());
            collectStorageMetrics(connection, metrics);
            
            // 4. JVM 메트릭
            logger.debug("노드 {} - JVM 메트릭 수집 시작", node.getName());
            collectJvmMetrics(connection, metrics);
            
            // 5. 네트워크 메트릭
            logger.debug("노드 {} - 네트워크 메트릭 수집 시작", node.getName());
            collectNetworkMetrics(connection, metrics);

            logger.info("노드 {} 메트릭 수집 완료 - 캐시: {}개, JVM: {}, 네트워크: {}", 
                    node.getName(),
                    metrics.getCacheMetrics() != null ? metrics.getCacheMetrics().size() : 0,
                    metrics.getJvmMetrics() != null ? "수집됨" : "수집실패",
                    metrics.getNetworkMetrics() != null ? "수집됨" : "수집실패");

        } catch (Exception e) {
            logger.error("노드 {} 메트릭 수집 중 오류: {}", node.getName(), e.getMessage(), e);
            metrics.setConnected(false);
            metrics.setErrorMessage(e.getMessage());
        }

        return metrics;
    }

    /**
     * 클러스터 메트릭 수집
     */
    private void collectClusterMetrics(MBeanServerConnection connection, NodeMetrics metrics) {
        String clusterMBean = "org.apache:clsLdr=*,igniteInstanceName=*,group=Kernal,name=ClusterMetricsMXBeanImpl";
        logger.debug("클러스터 MBean 쿼리: {}", clusterMBean);
        
        Map<String, Object> clusterData = jmxConnectionService.getAttributes(connection, clusterMBean,
        "TopologyVersion", "BusyTimePercentage");
        logger.debug("클러스터 메트릭 결과: {}", clusterData);
        
        metrics.setTopologyVersion((Long) clusterData.get("TopologyVersion"));
        metrics.setBusyTimePercentage((Float) clusterData.get("BusyTimePercentage"));
    }

    /**
     * 캐시 이름 목록 조회
     */
    private Set<String> getCacheNames(MBeanServerConnection connection) {
        Set<String> cacheNames = new HashSet<>();
        try {
            // 캐시 MBean 패턴으로 조회
            String pattern = "org.apache:clsLdr=*,igniteInstanceName=*,group=views,name=caches";
            logger.debug("캐시 MBean 패턴 쿼리: {}", pattern);            
            TabularData td = (TabularData) jmxConnectionService.getAttribute(connection, pattern, "views");            
            for (Object value : td.values()) {
                CompositeData cd = (CompositeData) value;
                String cacheName = (String) cd.get("cacheName");
                logger.debug("캐시 이름: {}", cacheName);
                if (!cacheName.equals("ignite-sys-cache")) {
                    cacheNames.add(cacheName);
                    logger.debug("캐시 발견: {}", cacheName);
                }
            }
            logger.debug("발견된 캐시 MBean 개수: {}", td.size());
        } catch (Exception e) {
            logger.warn("캐시 이름 조회 실패: {}", e.getMessage());
        }
        return cacheNames;
    }

    /**
     * 캐시 메트릭 수집
     */
    private void collectCacheMetrics(MBeanServerConnection connection, NodeMetrics metrics) {
        try {
            // 캐시 목록 조회
            Set<String> cacheNames = getCacheNames(connection);
            logger.debug("발견된 캐시 목록: {}", cacheNames);
            
            Map<String, Map<String, Object>> cacheMetrics = new HashMap<>();
            for (String cacheName : cacheNames) {
                String cacheMBean = "org.apache:clsLdr=*,igniteInstanceName=*,group=" + cacheName + ",name=\"org.apache.ignite.internal.processors.cache.CacheLocalMetricsMXBeanImpl\"";
                logger.debug("캐시 {} MBean 쿼리: {}", cacheName, cacheMBean);
                
                Map<String, Object> cacheData = jmxConnectionService.getAttributes(connection, cacheMBean,
                        "CacheSize", "CacheGets", "CachePuts", "CacheRemovals", "CacheHits", "CacheMisses", "CacheHitPercentage",
                        "OffHeapEntriesCount", "CacheEvictions", "AveragePutTime", "AverageGetTime");
                
                logger.debug("캐시 {} 메트릭 결과: {}", cacheName, cacheData);
                cacheMetrics.put(cacheName, cacheData);
            }
            
            metrics.setCacheMetrics(cacheMetrics);
            logger.info("캐시 메트릭 수집 완료: {}개 캐시", cacheMetrics.size());
        } catch (Exception e) {
            logger.warn("캐시 메트릭 수집 실패: {}", e.getMessage());
        }
    }

    /**
     * 스토리지 이름 목록 조회
     */
    private Set<String> getStorageNames(MBeanServerConnection connection) {
        Set<String> storageNames = new HashSet<>();
        try {
            // 스토리지 MBean 패턴으로 조회
            String pattern = "org.apache:clsLdr=*,igniteInstanceName=*,group=DataRegionMetrics,name=*";
            logger.debug("스토리지 MBean 패턴 쿼리: {}", pattern);            
            Set<ObjectName> objNames = jmxConnectionService.getObjectNames(connection, pattern);
            Iterator<ObjectName> it = objNames.iterator();
            while (it.hasNext()) {
                ObjectName objName = it.next();
                String storageName = (String) objName.getKeyProperty("name");
                logger.debug("스토리지 이름: {}", storageName);
                if (!storageName.endsWith("MemPlc") && !storageName.equals("TxLog")) {
                    storageNames.add(storageName);
                    logger.debug("스토리지 발견: {}", storageName);
                }
            }
            logger.debug("발견된 스토리지 MBean 개수: {}", objNames.size());
        } catch (Exception e) {
            logger.warn("스토리지 이름 조회 실패: {}", e.getMessage());
        }
        return storageNames;
    }

    /**
     * 스토리지 메트릭 수집
     */
    private void collectStorageMetrics(MBeanServerConnection connection, NodeMetrics metrics) {
        try {
            // 스토리지 목록 조회
            Set<String> storageNames = getStorageNames(connection);
            logger.debug("발견된 스토리지 목록: {}", storageNames);
            
            Map<String, Map<String, Object>> storageMetrics = new HashMap<>();
            for (String storageName : storageNames) {
                String storageMBean = "org.apache:clsLdr=*,igniteInstanceName=*,group=DataRegionMetrics,name=" + storageName;
                logger.debug("스토리지 {} MBean 쿼리: {}", storageName, storageMBean);
                
                Map<String, Object> storageData = jmxConnectionService.getAttributes(connection, storageMBean,
                        "TotalAllocatedSize", "OffHeapSize", "OffheapUsedSize", "PhysicalMemorySize", "InitialSize", "MaxSize");
                
                logger.debug("스토리지 메트릭 결과: {}", storageData);
                storageMetrics.put(storageName, storageData);                
            }

            metrics.setStorageMetrics(storageMetrics);
            logger.info("스토리지 메트릭 수집 완료: {}개 캐시", storageMetrics.size());
        } catch (Exception e) {
            logger.warn("스토리지 메트릭 수집 실패: {}", e.getMessage());
        }

    }

    /**
     * JVM 메트릭 수집
     */
    private void collectJvmMetrics(MBeanServerConnection connection, NodeMetrics metrics) {
        Map<String, Object> jvmData = new HashMap<>();
        
        // Memory
        String memoryMBean = "java.lang:type=Memory";
        logger.debug("JVM Memory MBean 쿼리: {}", memoryMBean);
        Map<String, Object> memoryData = new HashMap<>();
        CompositeData heapData = (CompositeData) jmxConnectionService.getAttribute(connection, memoryMBean, "HeapMemoryUsage");
        memoryData.put("HeapMemoryUsage", convertCompositeDataToMap(heapData));        
        CompositeData nonHeapData = (CompositeData) jmxConnectionService.getAttribute(connection, memoryMBean, "NonHeapMemoryUsage");            
        memoryData.put("NonHeapMemoryUsage", convertCompositeDataToMap(nonHeapData));
        logger.debug("JVM Memory 메트릭 결과: {}", memoryData);
        jvmData.put("memory", memoryData);
        
        // Threads
        String threadMBean = "java.lang:type=Threading";
        logger.debug("JVM Threading MBean 쿼리: {}", threadMBean);
        Map<String, Object> threadData = jmxConnectionService.getAttributes(connection, threadMBean,
                "ThreadCount", "PeakThreadCount");
        logger.debug("JVM Threading 메트릭 결과: {}", threadData);
        jvmData.put("threads", threadData);
        
        // OS
        String osMBean = "java.lang:type=OperatingSystem";
        logger.debug("JVM OS MBean 쿼리: {}", osMBean);
        Map<String, Object> osData = jmxConnectionService.getAttributes(connection, osMBean,
                "SystemLoadAverage", "ProcessCpuLoad", "SystemCpuLoad");
        logger.debug("JVM OS 메트릭 결과: {}", osData);
        jvmData.put("os", osData);
        
        metrics.setJvmMetrics(jvmData);
        logger.info("JVM 메트릭 수집 완료: Memory={}, Threads={}, OS={}", 
                memoryData.size(), threadData.size(), osData.size());
    }

    /**
     * 네트워크 메트릭 수집
     */
    private void collectNetworkMetrics(MBeanServerConnection connection, NodeMetrics metrics) {
        try {
            String commMBean = "org.apache:clsLdr=*,igniteInstanceName=*,group=SPIs,name=TcpCommunicationSpi";
            logger.debug("네트워크 Communication MBean 쿼리: {}", commMBean);
            Map<String, Object> commData = jmxConnectionService.getAttributes(connection, commMBean,
                    "SentMessagesCount", "ReceivedMessagesCount", "SentBytesCount", "ReceivedBytesCount",
                    "OutboundMessagesQueueSize");
            logger.debug("네트워크 Communication 메트릭 결과: {}", commData);
            
            String discoverMBean = "org.apache:clsLdr=*,igniteInstanceName=*,group=SPIs,name=TcpDiscoverySpi";
            logger.debug("네트워크 Discovery MBean 쿼리: {}", commMBean);
            Map<String, Object> discoverData = jmxConnectionService.getAttributes(connection, discoverMBean,
                    "MaxMessageProcessingTime", "MessageWorkerQueueSize", "TotalProcessedMessages", "TotalReceivedMessages",
                    "SpiState");
            logger.debug("네트워크 Discovery 메트릭 결과: {}", discoverData);
            
            Map<String, Object> networkData = new HashMap<>();
            networkData.put("communication", commData);
            networkData.put("discovery", discoverData);

            metrics.setNetworkMetrics(networkData);
            logger.info("네트워크 메트릭 수집 완료: Communication={}, Discovery={}", commData.size(), discoverData.size());
        } catch (Exception e) {
            logger.warn("네트워크 메트릭 수집 실패: {}", e.getMessage());
        }
    }

    private Map<String, Object> convertCompositeDataToMap(CompositeData compositeData) {
        Map<String, Object> map = new HashMap<>();
        if (compositeData == null) {
            return map;
        }
        CompositeType compositeType = compositeData.getCompositeType();
        for (String key : compositeType.keySet()) {
            Object value = compositeData.get(key);
            map.put(key, value);
        }
        return map;
    }

} 