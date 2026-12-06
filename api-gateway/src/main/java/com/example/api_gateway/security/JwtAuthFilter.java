package com.example.api_gateway.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;

import reactor.core.publisher.Mono;

/**
 * Filtro global del API Gateway:
 * 1. Autenticación: exige un token JWT válido (firmado con HS256) en las rutas de los microservicios.
 * 2. Autorización (RBAC): revisa el rol del token según el método y la ruta.
 * 3. Auditoría: registra los accesos denegados.
 */
@Component
public class JwtAuthFilter implements GlobalFilter, Ordered {

    private static final Logger log = LoggerFactory.getLogger("Seguridad");
    private static final Pattern ROL = Pattern.compile("\"rol\"\\s*:\\s*\"([A-Z]+)\"");
    private static final Pattern SUB = Pattern.compile("\"sub\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern EXP = Pattern.compile("\"exp\"\\s*:\\s*(\\d+)");

    private final byte[] clave;

    public JwtAuthFilter(@Value("${JWT_SECRET}") String secreto) {
        if (secreto == null || secreto.length() < 32) {
            throw new IllegalStateException("Revisar variable de entorno JWT_SECRET (mínimo 32 caracteres)");
        }
        this.clave = secreto.getBytes(StandardCharsets.UTF_8);
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String ruta = request.getPath().value();
        String metodo = request.getMethod().name();

        // Solo se protegen las rutas de los microservicios (login y documentación son públicos)
        if (!requiereToken(ruta) || "OPTIONS".equals(metodo)) {
            return chain.filter(exchange);
        }

        String cabecera = request.getHeaders().getFirst("Authorization");
        if (cabecera == null || !cabecera.startsWith("Bearer ")) {
            log.warn("Acceso sin token: {} {} desde {}", metodo, ruta, request.getRemoteAddress());
            return responder(exchange, HttpStatus.UNAUTHORIZED, "Token no enviado");
        }

        String payload = verificarToken(cabecera.substring(7));
        if (payload == null) {
            log.warn("Token inválido o expirado: {} {} desde {}", metodo, ruta, request.getRemoteAddress());
            return responder(exchange, HttpStatus.UNAUTHORIZED, "Token inválido o expirado");
        }

        String rol = buscar(ROL, payload);
        String usuario = buscar(SUB, payload);
        if (!tienePermiso(rol, metodo, ruta)) {
            log.warn("Acceso denegado por rol: usuario={} rol={} {} {}", usuario, rol, metodo, ruta);
            return responder(exchange, HttpStatus.FORBIDDEN, "No tienes permisos para esta operación");
        }

        // El token se reenvía tal cual: cada microservicio lo vuelve a verificar
        return chain.filter(exchange);
    }

    private boolean requiereToken(String ruta) {
        boolean esMicroservicio = ruta.startsWith("/api/clientes")
                || ruta.startsWith("/api/productos")
                || ruta.startsWith("/api/facturas");
        boolean esDocumentacion = ruta.startsWith("/api/clientes/docs") || ruta.startsWith("/api/facturas/docs");
        return esMicroservicio && !esDocumentacion;
    }

    /**
     * Reglas de autorización (RBAC):
     * - ADMINISTRADOR: todas las operaciones.
     * - USUARIO: consultar clientes, productos y facturas; registrar facturas y manejar sus detalles.
     */
    private boolean tienePermiso(String rol, String metodo, String ruta) {
        if ("ADMINISTRADOR".equals(rol)) {
            return true;
        }
        if (!"USUARIO".equals(rol)) {
            return false;
        }
        if ("GET".equals(metodo)) {
            return true;
        }
        boolean esFacturaNueva = "POST".equals(metodo) && ruta.matches("/api/facturas/?");
        boolean esDetalle = ruta.matches("/api/facturas/[^/]+/detalles(/.*)?");
        return esFacturaNueva || esDetalle;
    }

    /** Verifica la firma HS256 y la expiración. Devuelve el payload (JSON) o null si no es válido. */
    private String verificarToken(String token) {
        try {
            String[] partes = token.split("\\.");
            if (partes.length != 3) {
                return null;
            }

            String cabecera = new String(Base64.getUrlDecoder().decode(partes[0]), StandardCharsets.UTF_8);
            if (!cabecera.replace(" ", "").contains("\"alg\":\"HS256\"")) {
                return null;
            }

            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(clave, "HmacSHA256"));
            byte[] firmaEsperada = mac.doFinal((partes[0] + "." + partes[1]).getBytes(StandardCharsets.UTF_8));
            byte[] firmaRecibida = Base64.getUrlDecoder().decode(partes[2]);
            if (!MessageDigest.isEqual(firmaEsperada, firmaRecibida)) {
                return null;
            }

            String payload = new String(Base64.getUrlDecoder().decode(partes[1]), StandardCharsets.UTF_8);
            String exp = buscar(EXP, payload);
            if (exp == null || Long.parseLong(exp) < System.currentTimeMillis() / 1000) {
                return null;
            }
            return payload;
        } catch (Exception e) {
            return null;
        }
    }

    private String buscar(Pattern patron, String texto) {
        Matcher m = patron.matcher(texto);
        return m.find() ? m.group(1) : null;
    }

    private Mono<Void> responder(ServerWebExchange exchange, HttpStatus estado, String mensaje) {
        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(estado);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);
        String json = "{\"status\":" + estado.value() + ",\"mensaje\":\"" + mensaje + "\"}";
        DataBuffer buffer = response.bufferFactory().wrap(json.getBytes(StandardCharsets.UTF_8));
        return response.writeWith(Mono.just(buffer));
    }

    @Override
    public int getOrder() {
        return -100;
    }
}
