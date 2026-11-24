# Build stage
FROM maven:3.9.6-eclipse-temurin-17-alpine AS builder
WORKDIR /workspace
COPY pom.xml .
COPY discovery-server ./discovery-server
COPY api-gateway ./api-gateway
COPY user-service ./user-service
COPY hall-service ./hall-service
COPY booking-service ./booking-service
RUN mvn clean package -DskipTests -pl discovery-server -am

# Runtime stage
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=builder /workspace/discovery-server/target/*.jar app.jar
EXPOSE 8761
ENTRYPOINT ["java", "-jar", "app.jar"]
