FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /workspace
COPY saferoute-deploy.tar.gz .
RUN tar -xzf saferoute-deploy.tar.gz --strip-components=1 \
    && mvn -q package -DskipTests

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /workspace/target/saferoute-1.0.0.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
