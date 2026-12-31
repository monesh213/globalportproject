# One image: the React website served by the Spring Boot API.
FROM node:22 AS web
WORKDIR /web
COPY globalport-app/package.json globalport-app/package-lock.json ./
RUN npm ci
COPY globalport-app .
RUN VITE_API_URL=/ SERVE_ROOT=1 npm run build

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY globalport-backend/pom.xml .
COPY globalport-backend/src src
COPY --from=web /web/dist src/main/resources/static
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
USER 1001
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=70", "-jar", "app.jar"]
