package university.finalproject.backend.dto;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** What the browser may choose. Profile, likes, dislikes and today's meals are added by the server. */
public record RecommendationRequest(
        @Pattern(regexp = "breakfast|lunch|dinner|snack|any") String slot,
        @Min(1) @Max(60) Integer n,
        @Min(5) @Max(600) Integer maxMinutes,
        @Size(max = 10) List<String> categories,
        Long seed,
        Boolean withImage,
        LocalDate date) {
}
