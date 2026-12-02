package university.finalproject.backend.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public final class MealDtos {
    private MealDtos() {
    }

    public record MealLogRequest(
            LocalDate date,
            @Pattern(regexp = "breakfast|lunch|dinner|snack") String slot,
            @NotNull Long recipeId,
            @DecimalMin("0.25") @DecimalMax("10") Double servings) {
    }

    public record MealLogDto(Long id, LocalDate date, String slot, Long recipeId, String name, String image,
            Double servings, Double calories, Double protein, Double fat, Double carbs) {
    }

    /** Everything the dashboard needs for one day. */
    public record DaySummary(LocalDate date, JsonNode needs, Map<String, Double> consumed, List<MealLogDto> meals) {
    }

    public record HistoryPoint(LocalDate date, Map<String, Double> consumed) {
    }
}
