package university.finalproject.backend.controller;

import java.util.List;
import java.util.Optional;

import org.apache.catalina.connector.Response;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import university.finalproject.backend.entites.AppUser;
import university.finalproject.backend.entites.UserIngredientCount;
import university.finalproject.backend.entites.UserLike;
import university.finalproject.backend.repository.UserIngredientCountRepo;
import university.finalproject.backend.services.UserLikeService;
import university.finalproject.backend.services.UserService;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

@RestController
@RequestMapping("/v1/backend/controller/likes")
public class UserLikeController {

    @Autowired
    private UserIngredientCountRepo userIngredientCountRepo;

    @Autowired
    private UserLikeService userLikeService;

    @Autowired
    private UserService userService;

    @GetMapping("/allLiked/{id}")
    public ResponseEntity<?> getAllLikedRecipes(@PathVariable Long id) {
        List<UserLike> likedRecipes = userLikeService.findAllByUserId(id);
        if (likedRecipes.isEmpty()) {
            return ResponseEntity.ok("No liked recipes yet");
        }
        return ResponseEntity.ok(likedRecipes);
    }

    @PostMapping("like")
    public ResponseEntity<?> likeRecipe(@RequestBody UserLikeRequest request) {
        Optional<AppUser> userOpt = userService.findById(request.getUserId());
        if (userOpt.isEmpty())
            return ResponseEntity.badRequest().body("User not found");

        AppUser user = userOpt.get();
        if (userLikeService.existsByUserIdAndRecipId(user.getId(), request.getRecipeId())) {
            return ResponseEntity.badRequest().body("Recipe already liked");
        }

        UserLike userLike = new UserLike();
        userLike.setUser(user);
        userLike.setRecipId(request.getRecipeId());
        userLike.setRecipeName(request.getRecipeName());
        userLike.setRecipeCategory(request.getRecipeCategory());
        userLike.setImageUrl(request.getImageUrl());
        // userLike.setIngredients(request.getIngredients());

        userLikeService.addUserLike(user, userLike, request.getIngredients());
        return ResponseEntity.ok("Recipe liked");
    }

    @PostMapping("/unlike")
    public ResponseEntity<?> unlikeRecipe(@RequestBody UserLikeRequest request) {
        Optional<AppUser> userOpt = userService.findById(request.getUserId());
        if (userOpt.isEmpty())
            return ResponseEntity.badRequest().body("User not found");

        AppUser user = userOpt.get();
        userLikeService.deleteByUserIdAndRecipId(user.getId(), request.getRecipeId());
        return ResponseEntity.ok("Recipe unliked");
    }

    @GetMapping("/{userId}")
    public ResponseEntity<List<UserLike>> getUserLikes(@PathVariable Long userId) {
        Optional<AppUser> userOpt = userService.findById(userId);
        if (userOpt.isEmpty())
            return ResponseEntity.badRequest().build();

        return ResponseEntity.ok(userLikeService.findByUser(userOpt.get()));
    }

    @GetMapping("/top-ingredients/{userId}")
    public ResponseEntity<?> getTopIngredients(@PathVariable Long userId) {
        Optional<AppUser> userOpt = userService.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.badRequest().body("User not found");
        }

        List<UserIngredientCount> topIngredients = userIngredientCountRepo.findTop10ByUserIdOrderByCountDesc(userId);
        return ResponseEntity.ok(topIngredients);
    }

    // this functin retrieves the top 5 recipe categories for a user
    @GetMapping("/top-categories/{userId}")
    public List<String> getTop5Categories(@PathVariable Long userId) {
        return userLikeService.getTop5RecipeCategories(userId);
    }

}
