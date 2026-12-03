package university.finalproject.backend.controller;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.JsonNode;

import jakarta.validation.Valid;
import university.finalproject.backend.dto.RecommendationRequest;
import university.finalproject.backend.entity.UserProfile;
import university.finalproject.backend.repository.UserProfileRepository;
import university.finalproject.backend.service.MlClient;
import university.finalproject.backend.service.ProfileService;
import university.finalproject.backend.service.RecipeService;
import university.finalproject.backend.service.RecommendationService;

@RestController
@RequestMapping("/api")
public class RecipeController {
    private final MlClient ml;
    private final RecipeService recipes;
    private final RecommendationService recommendations;
    private final UserProfileRepository profiles;

    public RecipeController(MlClient ml, RecipeService recipes, RecommendationService recommendations,
            UserProfileRepository profiles) {
        this.ml = ml;
        this.recipes = recipes;
        this.recommendations = recommendations;
        this.profiles = profiles;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("status", "ok", "recommender", ml.isUp() ? "up" : "down");
    }

    @GetMapping("/meta")
    public JsonNode meta() {
        return ml.get("/meta", Map.of());
    }

    @PostMapping("/recommendations")
    public JsonNode recommend(@AuthenticationPrincipal Long userId, @Valid @RequestBody RecommendationRequest req) {
        return recommendations.recommend(userId, req);
    }

    @PostMapping("/meal-plan")
    public JsonNode mealPlan(@AuthenticationPrincipal Long userId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long seed) {
        return recommendations.mealPlan(userId, date, seed);
    }

    @GetMapping("/recipes/search")
    public JsonNode search(@AuthenticationPrincipal Long userId, @RequestParam(defaultValue = "") String q,
            @RequestParam(required = false) String slot, @RequestParam(required = false) String category,
            @RequestParam(required = false) Integer maxMinutes, @RequestParam(defaultValue = "0") int offset,
            @RequestParam(defaultValue = "24") int n) {
        Map<String, Object> params = preferenceParams(userId);
        params.put("q", q);
        params.put("slot", slot);
        params.put("category", category);
        params.put("max_minutes", maxMinutes);
        params.put("offset", Math.max(offset, 0));
        params.put("n", Math.min(Math.max(n, 1), 60));
        return ml.get("/search", params);
    }

    @GetMapping("/recipes/{id}")
    public JsonNode details(@PathVariable Long id) {
        return recipes.details(id);
    }

    @GetMapping("/recipes/{id}/similar")
    public JsonNode similar(@AuthenticationPrincipal Long userId, @PathVariable Long id,
            @RequestParam(defaultValue = "8") int n) {
        Map<String, Object> params = preferenceParams(userId);
        params.put("n", Math.min(Math.max(n, 1), 30));
        return ml.get("/recipes/" + id + "/similar", params);
    }

    /** Search and "similar" also respect the user's diet and dislikes. */
    private Map<String, Object> preferenceParams(Long userId) {
        Map<String, Object> m = new LinkedHashMap<>();
        UserProfile p = profiles.findByUserId(userId).orElse(null);
        if (p != null) {
            m.put("diet", String.join(",", ProfileService.split(p.getDiets())));
            m.put("disliked", String.join(",", ProfileService.split(p.getDislikedIngredients())));
        }
        return m;
    }
}
