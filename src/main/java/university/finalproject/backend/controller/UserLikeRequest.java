package university.finalproject.backend.controller;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Builder
@Data
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
public class UserLikeRequest {
    private Long userId;
    private Long recipeId;
    private String recipeName;
    private String recipeCategory;
    private List<String> ingredients;
    private String imageUrl;

}
