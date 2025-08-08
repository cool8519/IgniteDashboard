package com.ignite.dashboard.service;

import com.ignite.dashboard.config.IgniteProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import javax.management.MBeanServerConnection;
import javax.management.MalformedObjectNameException;
import javax.management.ObjectName;
import javax.management.remote.JMXConnector;
import javax.management.remote.JMXConnectorFactory;
import javax.management.remote.JMXServiceURL;

import java.io.File;
import java.io.IOException;
import java.lang.management.ManagementFactory;
import java.lang.reflect.Method;
import java.net.URLClassLoader;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * JMX 연결 관리 서비스
 */
@Service
public class JmxConnectionService {

    private static final Logger logger = LoggerFactory.getLogger(JmxConnectionService.class);

    public static void addAttachToolsToClasspath() throws Exception {
        Float vm_version = Float.valueOf(Float.parseFloat(System.getProperty("java.specification.version")));
        if (vm_version.floatValue() > 1.8F) {
          logger.debug("In Java 9 and later, you don't need to add the library for Attach to the classpath.");
          return;
        } 
        URLClassLoader loader = (URLClassLoader)ClassLoader.getSystemClassLoader();
        Method method = URLClassLoader.class.getDeclaredMethod("addURL", new Class[] { java.net.URL.class });
        method.setAccessible(true);
        
        String java_home = System.getProperty("java.home");
        File f_javahome = new File(java_home);
        if (java_home.endsWith("jre")) {
          f_javahome = f_javahome.getParentFile();
        }
        File f_tools = new File(f_javahome.getAbsoluteFile() + File.separator + "lib" + File.separator + "tools.jar");
        if (f_tools.exists()) {
          try {
            method.invoke(loader, new Object[] { f_tools.toURI().toURL() });
            logger.debug("Added library to classpath : {}", f_tools.getCanonicalPath());
          } catch (Exception e) {
            logger.error("Failed to add library to classpath : {}", f_tools.getCanonicalPath());
            throw e;
          } 
        } else {
          throw new Exception("Not support attach mode in JRE : JAVA_HOME='" + java_home + "'");
        } 
    }

    /**
     * PID를 통한 로컬 JMX 연결
     */
    public MBeanServerConnection connectByPid(int pid) throws IOException {
        logger.info("PID {} 로컬 JMX 연결 시도", pid);
        try {
            try {
                addAttachToolsToClasspath();
            } catch (Exception e) {
                logger.warn("Failed to load classes for attach : {}", e.getMessage());
            } 
            String connectorAddress = getConnectorAddress(pid);
            if (connectorAddress != null) {
                logger.debug("PID {} JMX connector address 획득: {}", pid, connectorAddress);
                JMXServiceURL url = new JMXServiceURL(connectorAddress);
                JMXConnector connector = JMXConnectorFactory.connect(url);
                MBeanServerConnection connection = connector.getMBeanServerConnection();
                logger.info("PID {} 로컬 JMX 연결 성공", pid);
                return connection;
            } else {
                logger.warn("PID {} JMX connector address 획득 실패", pid);
            }
        } catch (ClassNotFoundException e) {
            logger.error("com.sun.tools.attach.VirtualMachine 클래스를 찾을 수 없습니다. JDK로 실행 중인지 확인하세요. (JRE에서는 동작하지 않음)", e);
            throw new IOException("JDK 환경에서만 PID attach가 지원됩니다. JAVA_HOME을 JDK로 설정하세요. Java 9 이상에서는 --add-modules jdk.attach 옵션이 필요합니다.", e);
        } catch (Exception e) {
            logger.warn("PID {} 로컬 연결 실패: {}", pid, e.getMessage());
        }
        throw new IOException("PID " + pid + " 연결 실패");
    }

    /**
     * 원격 JMX 연결
     */
    public MBeanServerConnection connectByRemote(String host, int port) throws IOException {
        logger.info("원격 JMX 연결 시도: {}:{}", host, port);
        try {
            String url = String.format("service:jmx:rmi:///jndi/rmi://%s:%d/jmxrmi", host, port);
            logger.debug("원격 JMX URL: {}", url);
            JMXServiceURL jmxUrl = new JMXServiceURL(url);
            
            Map<String, Object> env = new HashMap<>();
            logger.debug("원격 JMX 연결 환경 설정: {}", env);
            JMXConnector connector = JMXConnectorFactory.connect(jmxUrl, env);
            
            MBeanServerConnection connection = connector.getMBeanServerConnection();
            logger.info("원격 JMX 연결 성공: {}:{}", host, port);
            return connection;
        } catch (Exception e) {
            logger.error("원격 JMX 연결 실패 {}:{} - {}", host, port, e.getMessage(), e);
            throw new IOException("원격 JMX 연결 실패: " + e.getMessage(), e);
        }
    }

    /**
     * PID로부터 JMX connector address 가져오기
     */
    private String getConnectorAddress(int pid) throws ClassNotFoundException {
        logger.debug("PID {} JMX connector address 조회 시작", pid);
        try {
            // JDK 9+ 에서는 Attach API 사용
            Class<?> vmClass = Class.forName("com.sun.tools.attach.VirtualMachine");
            logger.debug("VirtualMachine 클래스 로드 성공");
            
            Object vm = vmClass.getMethod("attach", String.class).invoke(null, String.valueOf(pid));
            logger.debug("PID {} 프로세스에 attach 성공", pid);
            
            Object properties = vmClass.getMethod("getAgentProperties").invoke(vm);
            String connectorAddress = (String) properties.getClass().getMethod("getProperty", String.class)
                    .invoke(properties, "com.sun.management.jmxremote.localConnectorAddress");
            
            logger.debug("PID {} 초기 connector address: {}", pid, connectorAddress);
            
            if (connectorAddress == null) {
                // JMX agent가 시작되지 않은 경우 시작
                logger.debug("PID {} JMX agent 시작 시도", pid);
                String javaHome = System.getProperty("java.home");
                String agentPath = javaHome + "/lib/management-agent.jar";
                logger.debug("JMX agent 경로: {}", agentPath);
                
                vmClass.getMethod("loadAgent", String.class).invoke(vm, agentPath);
                logger.debug("PID {} JMX agent 로드 완료", pid);
                
                Object properties2 = vmClass.getMethod("getAgentProperties").invoke(vm);
                connectorAddress = (String) properties2.getClass().getMethod("getProperty", String.class)
                        .invoke(properties2, "com.sun.management.jmxremote.localConnectorAddress");
                logger.debug("PID {} 새 connector address: {}", pid, connectorAddress);
            }
            
            vmClass.getMethod("detach").invoke(vm);
            logger.debug("PID {} 프로세스 detach 완료", pid);
            return connectorAddress;
        } catch (ClassNotFoundException e) {
            throw e;
        } catch (Exception e) {
            logger.warn("PID {} JMX agent 시작 실패: {}", pid, e.getMessage(), e);
            return null;
        }
    }

    public Set<ObjectName> getObjectNames(MBeanServerConnection connection, String objectNamePattern) {
        Set<ObjectName> mbeanNames = new HashSet<>();
        try {
            ObjectName namePattern = new ObjectName(objectNamePattern);
            mbeanNames = connection.queryNames(namePattern, null);
        } catch (Exception e) {
            logger.warn("JMX MBean 검색시 오류가 발생했습니다. 패턴: {}", objectNamePattern);
        }
        return mbeanNames;
    }

    public ObjectName getObjectName(MBeanServerConnection connection, String objectNamePattern) {
        ObjectName objName = null;
        Set<ObjectName> mbeanNames = getObjectNames(connection, objectNamePattern);
        if (mbeanNames.isEmpty()) {
            logger.warn("JMX MBean을 찾을 수 없습니다. 패턴: {}", objectNamePattern);
        } else {
            objName = mbeanNames.iterator().next();
            if (mbeanNames.size() > 1) {
                logger.warn("패턴 {}에 대해 여러 MBean이 발견되었습니다. 첫 번째 MBean을 사용합니다: {}", objectNamePattern, objName);
            }
        }
        return objName;
    }


    /**
     * MBean 속성 가져오기
     */
    public Object getAttribute(MBeanServerConnection connection, String objectNamePattern, String attribute) {
        logger.debug("MBean 속성 조회: {} - {}", objectNamePattern, attribute);
        ObjectName objName = getObjectName(connection, objectNamePattern);
        try {
            Object value = connection.getAttribute(objName, attribute);
            logger.debug("MBean 속성 조회 성공: {} - {}", objectNamePattern, attribute);
            return value;
        } catch (Exception e) {
            logger.warn("MBean 속성 가져오기 실패: {} - {} - {}", objectNamePattern, attribute, e.getMessage());
            return null;
        }
    }

    /**
     * MBean 속성들 가져오기
     */
    public Map<String, Object> getAttributes(MBeanServerConnection connection, String objectNamePattern, String... attributes) {
        logger.debug("MBean 속성들 조회: {} - {}", objectNamePattern, String.join(", ", attributes));

        Map<String, Object> result = new HashMap<>();
        ObjectName objName = getObjectName(connection, objectNamePattern);
        try {
            for (String attribute : attributes) {
                try {
                    Object value = connection.getAttribute(objName, attribute);
                    result.put(attribute, value);
                    logger.debug("MBean 속성 조회 성공: {} - {}", objName, attribute);
                } catch (Exception e) {
                    logger.debug("MBean 속성 조회 실패: {} - {} - {}", objName, attribute, e.getMessage());
                    result.put(attribute, null);
                }
            }
            logger.debug("MBean 속성들 조회 완료: {} - {}개 성공", objName, result.size());
        } catch (Exception e) {
            logger.warn("MBean {} 속성들 가져오기 실패: {}", objName, e.getMessage());
        }
        return result;
    }
} 