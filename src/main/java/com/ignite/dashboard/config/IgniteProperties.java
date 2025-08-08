package com.ignite.dashboard.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.logging.Logger;

/**
 * Ignite 설정 Properties
 */
@Component
@ConfigurationProperties(prefix = "ignite")
public class IgniteProperties {

    private static final Logger logger = Logger.getLogger(IgniteProperties.class.getName());

    private final int MIN_POLL_INTERVAL = 5;
    private int pollInterval = 15;
    private List<ClusterNode> clusterNodes;

    public static class ClusterNode {
        private String name;
        private Integer pid;
        private String host = "localhost";
        private int port = 1099;

        // Getters and Setters
        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public Integer getPid() {
            return pid;
        }

        public void setPid(Integer pid) {
            this.pid = pid;
        }

        public String getHost() {
            return host;
        }

        public void setHost(String host) {
            this.host = host;
        }

        public int getPort() {
            return port;
        }

        public void setPort(int port) {
            this.port = port;
        }

        @Override
        public String toString() {
            return "ClusterNode{" +
                    "name='" + name + '\'' +
                    ", pid=" + pid +
                    ", host='" + host + '\'' +
                    ", port=" + port +
                    '}';
        }
    }

    // Getters and Setters
    public int getPollInterval() {
        return pollInterval;
    }

    public void setPollInterval(int pollInterval) {
        if (pollInterval < MIN_POLL_INTERVAL) {
            logger.warning("pollInterval is less than MIN_POLL_INTERVAL(" + MIN_POLL_INTERVAL + "), set to MIN_POLL_INTERVAL");
            this.pollInterval = MIN_POLL_INTERVAL;
        } else {
            this.pollInterval = pollInterval;
        }
    }

    public List<ClusterNode> getClusterNodes() {
        return clusterNodes;
    }

    public void setClusterNodes(List<ClusterNode> clusterNodes) {
        this.clusterNodes = clusterNodes;
    }
} 