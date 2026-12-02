package university.finalproject.backend.service;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import java.util.function.Supplier;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriBuilder;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import university.finalproject.backend.exception.ApiException;

/** Thin HTTP client for the Python recommendation service (mealRecommander/app.py). */
@Component
public class MlClient {
    private static final Logger log = LoggerFactory.getLogger(MlClient.class);
    private static final ObjectMapper JSON = new ObjectMapper();
    private final RestClient http;

    public MlClient(@Value("${ml.base-url}") String baseUrl) {
        HttpClient jdk = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(jdk);
        factory.setReadTimeout(Duration.ofSeconds(30));
        this.http = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
    }

    public JsonNode post(String path, Object body) {
        return call(() -> http.post().uri(path).contentType(MediaType.APPLICATION_JSON).body(body)
                .retrieve().body(JsonNode.class));
    }

    public JsonNode get(String path, Map<String, ?> params) {
        return call(() -> http.get().uri(b -> {
            UriBuilder ub = b.path(path);
            params.forEach((k, v) -> {
                if (v != null && !String.valueOf(v).isBlank()) {
                    ub.queryParam(k, v);
                }
            });
            return ub.build();
        }).retrieve().body(JsonNode.class));
    }

    public boolean isUp() {
        try {
            http.get().uri("/health").retrieve().toBodilessEntity();
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private JsonNode call(Supplier<JsonNode> request) {
        try {
            return request.get();
        } catch (HttpStatusCodeException e) {
            String text = "Recommendation error";
            try {
                JsonNode node = JSON.readTree(e.getResponseBodyAsString());
                if (node != null && node.hasNonNull("error")) {
                    text = node.get("error").asText();
                }
            } catch (Exception ignored) {
                // body was not JSON
            }
            throw new ApiException(HttpStatus.valueOf(e.getStatusCode().value()), text);
        } catch (ResourceAccessException e) {
            log.warn("Recommendation service unreachable: {}", e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "The recommendation service is not running. Start mealRecommander/app.py");
        }
    }
}
