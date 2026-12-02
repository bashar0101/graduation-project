package university.finalproject.backend;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import university.finalproject.backend.service.MlClient;

@SpringBootTest
@AutoConfigureMockMvc
class BackendApplicationTests {

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @MockBean
    MlClient ml;

    static final String PROFILE = """
            {"age":28,"gender":"male","weight":78,"height":180,"activityLevel":"moderate","goal":"gain_muscle",
             "diets":["halal"],"dislikedIngredients":["Mushrooms"],"likedIngredients":[],"maxMinutes":60}""";

    @BeforeEach
    void mockRecipeService() throws Exception {
        JsonNode card = json.readTree("""
                {"items":[{"id":42,"name":"Chicken Curry","category":"Curries","image":"http://img/x.jpg",
                "calories":500.0,"protein":40.0,"fat":20.0,"carbs":30.0}]}""");
        when(ml.post(eq("/recipes/batch"), any())).thenReturn(card);
        when(ml.post(eq("/recommend"), any())).thenReturn(json.readTree("{\"items\":[]}"));
        when(ml.post(eq("/needs"), any())).thenReturn(json.readTree("{\"needs\":{\"calories\":3000}}"));
    }

    private String register(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"firstName\":\"Ada\",\"lastName\":\"L\",\"email\":\"" + email + "\",\"password\":\"secret123\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.profileComplete").value(false))
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + json.readTree(body).get("token").asText();
    }

    @Test
    void protectedEndpointsNeedAToken() throws Exception {
        mvc.perform(get("/api/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/likes").header("Authorization", "Bearer not-a-token")).andExpect(status().isUnauthorized());
    }

    @Test
    void registerLoginAndDuplicateEmail() throws Exception {
        String token = register("ada@example.com");
        mvc.perform(get("/api/me").header("Authorization", token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("ada@example.com"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());

        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"firstName\":\"A\",\"lastName\":\"B\",\"email\":\"ADA@example.com\",\"password\":\"secret123\"}"))
                .andExpect(status().isConflict());

        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"Ada@Example.com\",\"password\":\"secret123\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.token").isString());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"ada@example.com\",\"password\":\"wrong-pass\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void validationErrorsNameTheFields() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                .content("{\"firstName\":\"\",\"lastName\":\"B\",\"email\":\"nope\",\"password\":\"123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.email").exists())
                .andExpect(jsonPath("$.fields.password").exists());
    }

    @Test
    void profileLikesMealsAndRecommendations() throws Exception {
        String token = register("bob@example.com");
        mvc.perform(get("/api/profile").header("Authorization", token)).andExpect(status().isNotFound());
        mvc.perform(put("/api/profile").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                .content(PROFILE)).andExpect(status().isOk()).andExpect(jsonPath("$.dislikedIngredients[0]").value("mushrooms"));
        // Saving again updates the same profile instead of creating a second one.
        mvc.perform(put("/api/profile").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                .content(PROFILE.replace("\"age\":28", "\"age\":29"))).andExpect(jsonPath("$.age").value(29));

        mvc.perform(post("/api/likes").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                .content("{\"recipeId\":42}")).andExpect(status().isCreated()).andExpect(jsonPath("$.name").value("Chicken Curry"));
        mvc.perform(post("/api/likes").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                .content("{\"recipeId\":42}")).andExpect(status().isCreated());
        mvc.perform(get("/api/likes").header("Authorization", token)).andExpect(jsonPath("$", hasSize(1)));

        mvc.perform(post("/api/meals").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                .content("{\"recipeId\":42,\"slot\":\"lunch\",\"servings\":2}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.calories").value(1000.0));
        mvc.perform(get("/api/meals").header("Authorization", token))
                .andExpect(jsonPath("$.consumed.calories").value(1000.0))
                .andExpect(jsonPath("$.needs.needs.calories").value(3000));

        mvc.perform(post("/api/recommendations").header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                .content("{\"slot\":\"dinner\",\"n\":5}")).andExpect(status().isOk());
        @SuppressWarnings("unchecked")
        ArgumentCaptor<Map<String, Object>> sent = ArgumentCaptor.forClass(Map.class);
        verify(ml).post(eq("/recommend"), sent.capture());
        Map<String, Object> body = sent.getValue();
        org.assertj.core.api.Assertions.assertThat(body.get("liked_ids")).asList().containsExactly(42L);
        org.assertj.core.api.Assertions.assertThat(body.get("disliked_ingredients")).asList().containsExactly("mushrooms");
        org.assertj.core.api.Assertions.assertThat(body.get("diet")).asList().containsExactly("halal");
        org.assertj.core.api.Assertions.assertThat(body.get("exclude_ids")).asList().containsExactly(42L);

        mvc.perform(delete("/api/likes/42").header("Authorization", token)).andExpect(status().isNoContent());
        mvc.perform(get("/api/likes").header("Authorization", token)).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void usersCannotDeleteOtherUsersMeals() throws Exception {
        String a = register("a@example.com");
        String b = register("b@example.com");
        String created = mvc.perform(post("/api/meals").header("Authorization", a).contentType(MediaType.APPLICATION_JSON)
                .content("{\"recipeId\":42}")).andReturn().getResponse().getContentAsString();
        long id = json.readTree(created).get("id").asLong();
        mvc.perform(delete("/api/meals/" + id).header("Authorization", b)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/meals/" + id).header("Authorization", a)).andExpect(status().isNoContent());
    }
}
