FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml .
COPY shared-kernel/pom.xml shared-kernel/pom.xml
COPY auth-service/pom.xml auth-service/pom.xml
COPY api-gateway/pom.xml api-gateway/pom.xml
COPY application-service/pom.xml application-service/pom.xml
COPY credit-rating-service/pom.xml credit-rating-service/pom.xml
COPY card-service/pom.xml card-service/pom.xml
COPY shared-kernel/src shared-kernel/src
COPY api-gateway/src api-gateway/src
RUN mvn -B -pl api-gateway -am -DskipTests package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S novabank && adduser -S novabank -G novabank
COPY --from=build /workspace/api-gateway/target/api-gateway-*.jar app.jar
USER novabank
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
