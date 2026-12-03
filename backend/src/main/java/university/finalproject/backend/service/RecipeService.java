package university.finalproject.backend.service;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;

/** Read-only recipe data served by the Python service. */
@Service
public class RecipeService {
    private final MlClient ml;

    public RecipeService(MlClient ml) {
        this.ml = ml;
    }

    /** Short recipe summary (name, image, macros). Used so likes and meal logs store trusted values. */
    public Optional<JsonNode> card(Long recipeId) {
        JsonNode items = ml.post("/recipes/batch", Map.of("ids", List.of(recipeId))).path("items");
        return items.isArray() && !items.isEmpty() ? Optional.of(items.get(0)) : Optional.empty();
    }

    public JsonNode details(Long recipeId) {
        return ml.get("/recipes/" + recipeId, Map.of());
    }
}
