package university.finalproject.backend.service;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;

import university.finalproject.backend.dto.MealDtos.MealLogDto;
import university.finalproject.backend.dto.RecommendationRequest;
import university.finalproject.backend.entity.UserProfile;

/**
 * Builds the full recommender request on the server. The browser only says which meal and filters it
 * wants; profile, likes, dislikes, diets and today's meals come from the database, so they cannot be
 * spoofed and are never exposed to other users.
 */
@Service
public class RecommendationService {
    private final MlClient ml;
    private final ProfileService profiles;
    private final LikeService likes;
    private final MealLogService meals;

    public RecommendationService(MlClient ml, ProfileService profiles, LikeService likes, MealLogService meals) {
        this.ml = ml;
        this.profiles = profiles;
        this.likes = likes;
        this.meals = meals;
    }

    @Transactional(readOnly = true)
    public JsonNode recommend(Long userId, RecommendationRequest req) {
        Map<String, Object> body = baseRequest(userId, req.date());
        body.put("slot", req.slot() == null ? "any" : req.slot());
        body.put("n", req.n() == null ? 12 : req.n());
        if (req.maxMinutes() != null) {
            body.put("max_minutes", req.maxMinutes());
        }
        if (req.categories() != null && !req.categories().isEmpty()) {
            body.put("categories", req.categories());
        }
        if (req.seed() != null) {
            body.put("seed", req.seed());
        }
        if (Boolean.TRUE.equals(req.withImage())) {
            body.put("with_image", true);
        }
        return ml.post("/recommend", body);
    }

    @Transactional(readOnly = true)
    public JsonNode mealPlan(Long userId, LocalDate date, Long seed) {
        Map<String, Object> body = baseRequest(userId, date);
        // A plan covers the whole day: start from zero and only avoid repeating dishes already eaten.
        body.remove("consumed");
        if (seed != null) {
            body.put("seed", seed);
        }
        return ml.post("/meal-plan", body);
    }

    @Transactional(readOnly = true)
    public JsonNode needs(Long userId) {
        return ml.post("/needs", Map.of("profile", ProfileService.mlProfile(profiles.require(userId))));
    }

    private Map<String, Object> baseRequest(Long userId, LocalDate date) {
        UserProfile p = profiles.require(userId);
        List<MealLogDto> today = meals.day(userId, date == null ? LocalDate.now() : date);
        Map<String, Object> body = new HashMap<>();
        body.put("profile", ProfileService.mlProfile(p));
        body.put("liked_ids", likes.ids(userId).stream().limit(200).toList());
        body.put("liked_ingredients", ProfileService.split(p.getLikedIngredients()));
        body.put("disliked_ingredients", ProfileService.split(p.getDislikedIngredients()));
        body.put("diet", ProfileService.split(p.getDiets()));
        body.put("consumed", MealLogService.totals(today));
        body.put("exclude_ids", today.stream().map(MealLogDto::recipeId).toList());
        if (p.getMaxMinutes() != null) {
            body.put("max_minutes", p.getMaxMinutes());
        }
        return body;
    }
}
