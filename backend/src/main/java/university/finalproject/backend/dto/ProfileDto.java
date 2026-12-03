package university.finalproject.backend.dto;

import java.util.List;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ProfileDto(
        @NotNull @Min(10) @Max(100) Integer age,
        @NotNull @Pattern(regexp = "male|female") String gender,
        @NotNull @DecimalMin("30") @DecimalMax("300") Double weight,
        @NotNull @DecimalMin("120") @DecimalMax("230") Double height,
        @NotNull @Pattern(regexp = "sedentary|light|moderate|active|very_active") String activityLevel,
        @NotNull @Pattern(regexp = "lose_weight|maintain_weight|gain_muscle") String goal,
        @Size(max = 5) List<@Pattern(regexp = "halal|no_pork|no_alcohol|vegetarian|vegan") String> diets,
        @Size(max = 30) List<@Size(max = 40) String> dislikedIngredients,
        @Size(max = 30) List<@Size(max = 40) String> likedIngredients,
        @Min(5) @Max(600) Integer maxMinutes) {
}
