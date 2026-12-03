package university.finalproject.backend.dto;

import java.time.Instant;

import jakarta.validation.constraints.NotNull;

public final class LikeDtos {
    private LikeDtos() {
    }

    public record LikeRequest(@NotNull Long recipeId) {
    }

    public record LikeDto(Long recipeId, String name, String category, String image, Double calories,
            Double protein, Double fat, Double carbs, Instant likedAt) {
    }

    public record CategoryCount(String category, long count) {
    }
}
