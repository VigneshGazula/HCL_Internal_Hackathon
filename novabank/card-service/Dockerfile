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
COPY card-service/src card-service/src
RUN mvn -B -pl card-service -am -DskipTests package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S novabank && adduser -S novabank -G novabank
COPY --from=build /workspace/card-service/target/card-service-*.jar app.jar
USER novabank
EXPOSE 8083
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
