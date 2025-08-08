@echo off
echo Starting 'Apache Ignite Dashboard' ...

REM Maven Build
echo Maven Build...
call mvn clean package -DskipTests

REM JAVA 경로 설정 (JDK 8 기준)
set JAVA_HOME=D:\JAVA\zulu8.66.0.15-ca-jdk8.0.352-win_x64

REM JAR 파일 실행 (tools.jar 포함)
echo Starting 'Apache Ignite Dashboard' ...
java -jar target/ignite-dashboard-1.0.0.jar %*

echo.
echo Dashboard Access: http://localhost:8080
echo Press Ctrl+C to stop.