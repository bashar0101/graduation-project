package university.finalproject.backend.controller;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Builder
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserLikeRequest {
    private Long userId;
    private Long recipeId;
    private String recipeName;
    private String recipeCategory;
    private List<String> ingredients;
}
