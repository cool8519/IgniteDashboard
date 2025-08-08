package com.ignite.dashboard.model;

import java.util.Map;

/**
 * 단일 노드 메트릭
 */
public class NodeMetrics {
    private String nodeName;
    private long timestamp;
    private boolean connected;
    private String errorMessage;

    // 클러스터 메트릭
    private Long topologyVersion;
    private Float busyTimePercentage;

    // 캐시 메트릭
    private Map<String, Map<String, Object>> cacheMetrics;

    // 스토리지 메트릭
    private Map<String, Map<String, Object>> storageMetrics;

    // JVM 메트릭
    private Map<String, Object> jvmMetrics;

    // 네트워크 메트릭
    private Map<String, Object> networkMetrics;

    // Getters and Setters
    public String getNodeName() {
        return nodeName;
    }

    public void setNodeName(String nodeName) {
        this.nodeName = nodeName;
    }

    public long getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(long timestamp) {
        this.timestamp = timestamp;
    }

    public boolean isConnected() {
        return connected;
    }

    public void setConnected(boolean connected) {
        this.connected = connected;
    }

    public String getErrorMessage() {
        return errorMessage;
    }

    public void setErrorMessage(String errorMessage) {
        this.errorMessage = errorMessage;
    }

    public Long getTopologyVersion() {
        return topologyVersion;
    }

    public void setTopologyVersion(Long topologyVersion) {
        this.topologyVersion = topologyVersion;
    }

    public Float getBusyTimePercentage() {
        return busyTimePercentage;
    }

    public void setBusyTimePercentage(Float busyTimePercentage) {
        this.busyTimePercentage = busyTimePercentage;
    }

    public Map<String, Map<String, Object>> getCacheMetrics() {
        return cacheMetrics;
    }

    public void setCacheMetrics(Map<String, Map<String, Object>> cacheMetrics) {
        this.cacheMetrics = cacheMetrics;
    }

    public Map<String, Map<String, Object>> getStorageMetrics() {
        return storageMetrics;
    }

    public void setStorageMetrics(Map<String, Map<String, Object>> storageMetrics) {
        this.storageMetrics = storageMetrics;
    }

    public Map<String, Object> getJvmMetrics() {
        return jvmMetrics;
    }

    public void setJvmMetrics(Map<String, Object> jvmMetrics) {
        this.jvmMetrics = jvmMetrics;
    }

    public Map<String, Object> getNetworkMetrics() {
        return networkMetrics;
    }

    public void setNetworkMetrics(Map<String, Object> networkMetrics) {
        this.networkMetrics = networkMetrics;
    }
} 