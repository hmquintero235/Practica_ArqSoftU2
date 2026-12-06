#etapa de construcion 1
FROM maven:3-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn -q -DskipTests package
#etpa de produccion 2
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# Usuario sin privilegios de root
RUN useradd --system --uid 1001 gateway
USER gateway
EXPOSE 3000
ENTRYPOINT ["java", "-jar", "app.jar"]
