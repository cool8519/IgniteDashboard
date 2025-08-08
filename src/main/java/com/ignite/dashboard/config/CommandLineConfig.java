package com.ignite.dashboard.config;

import java.util.logging.Logger;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * CLI 인자 처리
 */
@Component
public class CommandLineConfig implements ApplicationRunner {

    private static final Logger logger = Logger.getLogger(CommandLineConfig.class.getName());

    @Autowired
    private IgniteProperties igniteProperties;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        parseCommandLineArgs(args);
        printConfiguration();
    }

    /**
     * CLI 인자 파싱
     */
    private void parseCommandLineArgs(ApplicationArguments args) {
        // --ignite.pid=1234 형태의 인자 처리
        if (args.containsOption("ignite.pid")) {
            String pidStr = args.getOptionValues("ignite.pid").get(0);
            try {
                int pid = Integer.parseInt(pidStr);
                // 첫 번째 노드에 PID 설정
                if (igniteProperties.getClusterNodes() != null && !igniteProperties.getClusterNodes().isEmpty()) {
                    igniteProperties.getClusterNodes().get(0).setPid(pid);
                    logger.info("PID 설정 완료: " + pid);
                }
            } catch (NumberFormatException e) {
                logger.severe("잘못된 PID 형식: " + pidStr);
                System.exit(1);
            }
        }

        // --ignite.pollInterval=10 형태의 인자 처리
        if (args.containsOption("ignite.pollInterval")) {
            String intervalStr = args.getOptionValues("ignite.pollInterval").get(0);
            try {
                int interval = Integer.parseInt(intervalStr);
                igniteProperties.setPollInterval(interval);
                logger.info("폴링 간격 설정 완료: " + interval + "초");
            } catch (NumberFormatException e) {
                logger.severe("잘못된 폴링 간격 형식: " + intervalStr);
                System.exit(1);
            }
        }
    }

    /**
     * 설정 정보 출력
     */
    private void printConfiguration() {
        System.out.println("=== Apache Ignite Dashboard 설정 ===");
        System.out.println("폴링 간격: " + igniteProperties.getPollInterval() + "초");
        System.out.println("클러스터 노드:");
        
        if (igniteProperties.getClusterNodes() != null) {
            for (IgniteProperties.ClusterNode node : igniteProperties.getClusterNodes()) {
                System.out.println("  - " + node.getName() + 
                    (node.getPid() != null ? " (PID: " + node.getPid() + ")" : "") +
                    " -> " + node.getHost() + ":" + node.getPort());
            }
        }
        System.out.println("==================================");
    }
} 