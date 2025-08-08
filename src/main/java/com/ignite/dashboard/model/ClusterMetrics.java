package com.ignite.dashboard.model;

import java.util.List;

/**
 * 클러스터 전체 메트릭
 */
public class ClusterMetrics {
    private long timestamp;
    private int totalNodes;
    private int activeNodes;
    private List<NodeMetrics> nodes;

    // Getters and Setters
    public long getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(long timestamp) {
        this.timestamp = timestamp;
    }

    public int getTotalNodes() {
        return totalNodes;
    }

    public void setTotalNodes(int totalNodes) {
        this.totalNodes = totalNodes;
    }

    public int getActiveNodes() {
        return activeNodes;
    }

    public void setActiveNodes(int activeNodes) {
        this.activeNodes = activeNodes;
    }

    public List<NodeMetrics> getNodes() {
        return nodes;
    }

    public void setNodes(List<NodeMetrics> nodes) {
        this.nodes = nodes;
    }
} 