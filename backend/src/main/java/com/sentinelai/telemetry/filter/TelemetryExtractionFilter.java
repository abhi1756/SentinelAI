package com.sentinelai.telemetry.filter;

import com.sentinelai.telemetry.model.ApiEvent;
import com.sentinelai.telemetry.service.TelemetryAggregator;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class TelemetryExtractionFilter extends OncePerRequestFilter {

    private final TelemetryAggregator telemetryAggregator;
    private static final String SALT = "SentinelSalt_2026_SecureKey_#987";

    public TelemetryExtractionFilter(TelemetryAggregator telemetryAggregator) {
        this.telemetryAggregator = telemetryAggregator;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        long start = System.currentTimeMillis();
        String uri = request.getRequestURI();

        // Pass downstream to process request
        try {
            filterChain.doFilter(request, response);
        } finally {
            long duration = System.currentTimeMillis() - start;
            int status = response.getStatus();

            // Skip internal static assets or actuator telemetry
            if (!uri.startsWith("/actuator") && !uri.endsWith(".js") && !uri.endsWith(".css") && !uri.endsWith(".ico")) {
                String rawIp = request.getHeader("X-Forwarded-For");
                if (rawIp == null || rawIp.isBlank()) {
                    rawIp = request.getRemoteAddr();
                }
                String clientHash = hashClientIp(rawIp != null ? rawIp : "127.0.0.1");

                ApiEvent event = new ApiEvent(
                        clientHash,
                        request.getMethod(),
                        uri,
                        status,
                        duration,
                        Instant.now()
                );

                telemetryAggregator.recordEvent(event);
            }
        }
    }

    private String hashClientIp(String ip) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest((ip + SALT).getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (int i = 0; i < 8; i++) { // First 16 hex chars (64 bits)
                String hex = Integer.toHexString(0xff & hash[i]);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            return "anon_" + Math.abs(ip.hashCode());
        }
    }
}
