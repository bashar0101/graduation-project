package university.finalproject.backend.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.JsonNode;

import university.finalproject.backend.dto.LikeDtos.CategoryCount;
import university.finalproject.backend.dto.LikeDtos.LikeDto;
import university.finalproject.backend.entity.UserLike;
import university.finalproject.backend.exception.ApiException;
import university.finalproject.backend.repository.UserLikeRepository;

@Service
public class LikeService {
    private final UserLikeRepository likes;
    private final AuthService auth;
    private final RecipeService recipes;

    public LikeService(UserLikeRepository likes, AuthService auth, RecipeService recipes) {
        this.likes = likes;
        this.auth = auth;
        this.recipes = recipes;
    }

    @Transactional(readOnly = true)
    public List<LikeDto> list(Long userId) {
        return likes.findByUserIdOrderByCreatedAtDesc(userId).stream().map(LikeService::toDto).toList();
    }

    @Transactional(readOnly = true)
    public List<Long> ids(Long userId) {
        return likes.findRecipeIds(userId);
    }

    /** Idempotent: liking twice keeps one like. Recipe data comes from the recipe service, not the browser. */
    @Transactional
    public LikeDto like(Long userId, Long recipeId) {
        var existing = likes.findByUserIdAndRecipeId(userId, recipeId);
        if (existing.isPresent()) {
            return toDto(existing.get());
        }
        JsonNode card = recipes.card(recipeId).orElseThrow(() -> ApiException.notFound("Recipe"));
        UserLike l = new UserLike();
        l.setUser(auth.require(userId));
        l.setRecipeId(recipeId);
        l.setRecipeName(card.path("name").asText());
        l.setCategory(card.path("category").asText(null));
        l.setImageUrl(card.path("image").asText(""));
        l.setCalories(num(card, "calories"));
        l.setProtein(num(card, "protein"));
        l.setFat(num(card, "fat"));
        l.setCarbs(num(card, "carbs"));
        return toDto(likes.save(l));
    }

    @Transactional
    public void unlike(Long userId, Long recipeId) {
        likes.findByUserIdAndRecipeId(userId, recipeId).ifPresent(likes::delete);
    }

    @Transactional(readOnly = true)
    public List<CategoryCount> topCategories(Long userId) {
        return likes.countByCategory(userId).stream().limit(8)
                .map(r -> new CategoryCount((String) r[0], ((Number) r[1]).longValue())).toList();
    }

    static Double num(JsonNode n, String field) {
        return n.hasNonNull(field) ? n.get(field).asDouble() : null;
    }

    private static LikeDto toDto(UserLike l) {
        return new LikeDto(l.getRecipeId(), l.getRecipeName(), l.getCategory(), l.getImageUrl(), l.getCalories(),
                l.getProtein(), l.getFat(), l.getCarbs(), l.getCreatedAt());
    }
}
