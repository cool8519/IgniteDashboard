# Apache Ignite JMX 기반 실시간 웹 모니터링 대시보드

Apache Ignite 클러스터의 상태를 실시간으로 모니터링하기 위한 JMX 기반 웹 대시보드입니다.

## 🚀 주요 기능

- **실시간 모니터링**: WebSocket을 통한 실시간 메트릭 전송
- **JMX 기반**: Ignite 노드에 추가 소프트웨어 설치 불필요
- **다양한 메트릭**: 클러스터, 캐시, 스토리지, JVM, 네트워크 메트릭 수집
- **시각화**: Chart.js를 활용한 실시간 그래프 및 차트
- **유연한 설정**: CLI 인자, YAML 설정, 기본값 순으로 설정 적용

## 📋 요구사항

- **JDK 8 이상** (Java 8 권장)
- **Maven 3.6 이상**
- **Apache Ignite 클러스터** (JMX 활성화)
- **웹 브라우저** (Chrome, Firefox, Safari 등)

## 🛠️ 빌드 및 실행

### 1. 빌드

```bash
mvn clean package
```

### 2. 실행

#### 기본 실행 (application.yml 설정 사용)
```bash
java -jar target/ignite-dashboard-1.0.0.jar
```

#### PORT 변경 (기본: 8080)
```bash
java -jar target/ignite-dashboard-1.0.0.jar --server.port=9090
```

#### CLI 인자로 PID 설정
```bash
java -jar target/ignite-dashboard-1.0.0.jar --ignite.pid=12345
```

#### CLI 인자로 폴링 간격 설정
```bash
java -jar target/ignite-dashboard-1.0.0.jar --ignite.pollInterval=10
```

#### 여러 CLI 인자 조합
```bash
java -jar target/ignite-dashboard-1.0.0.jar \
  --ignite.pid=12345 \
  --ignite.pollInterval=10
```

#### 외부 설정 파일 사용
```bash
java -jar target/ignite-dashboard-1.0.0.jar \
  --spring.config.location=/your/path/application.yml
```

#### 개발 모드 실행 (Maven)
```bash
mvn spring-boot:run
```

## ⚙️ 설정

### application.yml 예시

```yaml
server:
  port: 8080

spring:
  application:
    name: ignite-dashboard

# Ignite 설정
ignite:
  # 폴링 간격 (초) - 최소 5초
  pollInterval: 15
  # 클러스터 노드 설정
  clusterNodes:
    - name: node1
      pid: null        # PID 기반 로컬 연결 (CLI 인자로 설정 가능)
      host: localhost  # 기본값: localhost
      port: 1099       # 기본값: 1099
    - name: node2
      host: 10.0.0.12  # 원격 JMX 연결
      port: 1099
    - name: node3
      host: 10.0.0.13
      port: 1099

# 로깅 설정
logging:
  level:
    com.ignite: DEBUG
    org.springframework.web: INFO
    org.springframework.messaging: INFO
    com.ignite.dashboard.config.WebSocketEventListener: INFO  # WebSocket 연결/해제 로깅
    com.ignite.dashboard.config.WebSocketConfig: INFO        # WebSocket 설정 로깅

# Actuator 설정 (헬스체크 등)
management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
```

### 설정 우선순위

1. **Command-line arguments** (최우선)
   - `--server.port=9090`: 대시보드 포트 설정
   - `--ignite.pid=12345`: 첫 번째 노드의 PID 설정
   - `--ignite.pollInterval=10`: 폴링 간격 설정 (최소 5초)
2. **application.yml** (fallback)
3. **기본값** (예: server.port=8080, ignite.pollInterval=15)

### 설정 제약사항

- **폴링 간격**: 최소 5초 (5초 미만 설정 시 자동으로 5초로 조정)
- **PID 설정**: CLI 인자로만 설정 가능 (첫 번째 노드에만 적용)
- **포트**: 기본 8080 (웹 서버), JMX 기본 1099

## 🌐 접속

애플리케이션 실행 후 웹 브라우저에서 다음 URL로 접속:

### 웹 대시보드
```
http://localhost:8080
```

### REST API 엔드포인트
```
GET http://localhost:8080/api/metrics/cluster    # 클러스터 메트릭
GET http://localhost:8080/api/metrics/node/{name} # 특정 노드 메트릭
```

### 헬스체크
```
GET http://localhost:8080/actuator/health        # 애플리케이션 상태
GET http://localhost:8080/actuator/info          # 애플리케이션 정보
GET http://localhost:8080/actuator/metrics       # 시스템 메트릭
```

### WebSocket 연결
```
ws://localhost:8080/ws                          # 실시간 메트릭 스트리밍
```

## 📊 WebSocket 모니터링

### 연결 상태 로깅
애플리케이션은 WebSocket 클라이언트의 연결/해제 이벤트를 자동으로 로깅합니다:

- **연결 이벤트**: 클라이언트 접속 시 세션 ID, 연결 시간, 사용자 정보 로깅
- **해제 이벤트**: 클라이언트 연결 해제 시 세션 ID, 해제 시간, 사용자 정보 로깅
- **구독 이벤트**: 클라이언트가 특정 토픽을 구독할 때 로깅
- **활성 연결 수**: 실시간으로 현재 연결된 클라이언트 수 추적

### 로그 예시
```
2024-01-15 10:30:15.123 [http-nio-8080-exec-1] INFO  WebSocketEventListener - === WebSocket 클라이언트 연결됨 ===
2024-01-15 10:30:15.124 [http-nio-8080-exec-1] INFO  WebSocketEventListener - 세션 ID: abc123def456
2024-01-15 10:30:15.125 [http-nio-8080-exec-1] INFO  WebSocketEventListener - 연결 시간: 2024-01-15 10:30:15
2024-01-15 10:30:15.126 [http-nio-8080-exec-1] INFO  WebSocketEventListener - 현재 활성 연결 수: 1
2024-01-15 10:30:15.127 [http-nio-8080-exec-1] INFO  WebSocketEventListener - =====================================
```

### 메트릭 수집 시 연결 정보
메트릭 수집 및 전송 시에도 현재 활성 WebSocket 연결 수가 로깅됩니다:

```
2024-01-15 10:30:30.456 [scheduling-1] INFO  MetricsScheduler - === 메트릭 수집 및 전송 완료 - 총 소요시간: 1250ms, 활성 연결: 3개 ===
```

## 🔧 JMX 연결 방식

### PID 기반 로컬 연결 (권장)
- `com.sun.tools.attach.VirtualMachine` 사용
- 로컬 프로세스에 직접 attach
- JMX agent 자동 시작
- **설정 방법**: `--ignite.pid=12345` CLI 인자 사용

### 원격 JMX 연결
- `javax.management.remote.JMXConnectorFactory` 사용
- RMI를 통한 원격 연결
- 호스트:포트 기반 접속
- **설정 방법**: application.yml의 host, port 설정
- **주의 사항**: Ignite 노드의 JVM 기동옵션에 아래와 같이 JMX Remote 설정 필요
```
-Dcom.sun.management.jmxremote -Dcom.sun.management.jmxremote.port=1099 -Dcom.sun.management.jmxremote.ssl=false -Dcom.sun.management.jmxremote.authenticate=false
```

### 연결 우선순위
1. **PID 기반 로컬 연결** (CLI 인자로 설정된 경우)
2. **원격 JMX 연결** (host:port 기반)
3. **연결 실패 시** 해당 노드 오프라인으로 표시

## 📁 프로젝트 구조

```
src/
├── main/
│   ├── java/com/ignite/dashboard/
│   │   ├── config/          # 설정 클래스들
│   │   │   ├── WebSocketConfig.java        # WebSocket 설정
│   │   │   ├── WebSocketEventListener.java # WebSocket 이벤트 리스너
│   │   │   └── IgniteProperties.java       # Ignite 설정 속성
│   │   ├── controller/      # REST API 컨트롤러
│   │   ├── model/          # 메트릭 모델 클래스들
│   │   ├── scheduler/      # 메트릭 수집 스케줄러
│   │   ├── service/        # JMX 연결 및 메트릭 수집 서비스
│   │   └── IgniteDashboardApplication.java
│   └── resources/
│       ├── static/         # 웹 대시보드 파일들
│       │   ├── index.html
│       │   └── js/
│       │       └── dashboard.js
│       └── application.yml
```


## 💡 사용 예시

### 1. 로컬 Ignite 프로세스 모니터링
```bash
# Ignite 프로세스 PID 확인
jps | grep Ignite

# PID로 대시보드 실행
java -jar target/ignite-dashboard-1.0.0.jar --ignite.pid=12345

# 웹 브라우저에서 접속
open http://localhost:8080
```

### 2. 원격 Ignite 클러스터 모니터링
```bash
# application.yml 설정 후 실행
java -jar target/ignite-dashboard-1.0.0.jar

# 또는 CLI 인자로 폴링 간격 조정
java -jar target/ignite-dashboard-1.0.0.jar --ignite.pollInterval=10
```

### 3. 개발 환경에서 실행
```bash
# Maven으로 개발 모드 실행
mvn spring-boot:run

# 또는 IDE에서 직접 실행
# IgniteDashboardApplication.java의 main 메서드 실행
```

## 📄 라이선스

이 프로젝트는 자유롭게 배포 가능합니다. 