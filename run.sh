#!/bin/bash

echo "Apache Ignite Dashboard 시작 중..."

# Maven 빌드
echo "Maven 빌드 중..."
mvn clean package -DskipTests

# tools.jar 경로 (JDK 8 기준)
TOOLS_JAR="$JAVA_HOME/lib/tools.jar"

# JAR 파일 실행 (tools.jar 포함)
echo "애플리케이션 시작 중..."
java -cp "$TOOLS_JAR:target/ignite-dashboard-1.0.0.jar" -jar target/ignite-dashboard-1.0.0.jar "$@"

echo ""
echo "대시보드 접속: http://localhost:8080"
echo "종료하려면 Ctrl+C를 누르세요."