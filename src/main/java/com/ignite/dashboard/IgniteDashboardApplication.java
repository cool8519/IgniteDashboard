package com.ignite.dashboard;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Apache Ignite JMX 기반 실시간 웹 모니터링 대시보드 메인 애플리케이션
 */
@SpringBootApplication
@EnableScheduling
public class IgniteDashboardApplication {

    public static void main(String[] args) {
        SpringApplication.run(IgniteDashboardApplication.class, args);
    }
} 