package university.finalproject.backend.services;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import jakarta.transaction.Transactional;
import university.finalproject.backend.entites.AppUser;
import university.finalproject.backend.entites.UserIngredientCount;
import university.finalproject.backend.entites.UserLike;
import university.finalproject.backend.repository.UserIngredientCountRepo;
import university.finalproject.backend.repository.UserLikeRepo;
import university.finalproject.backend.repository.UserRepo;

@Service
public class UserLikeService {

    @Autowired
    private UserLikeRepo userLikeRepo;

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private UserIngredientCountRepo userIngredientCountRepository;

    public UserLike addUserLike(AppUser user, UserLike like, List<String> ingredients) {
        // save the UserLike entity first (if not already saved)

        Optional<AppUser> userOptional = userRepo.findById(user.getId());
        if (userOptional.isEmpty()) {
            throw new IllegalArgumentException("User not found with id: " + user.getId());
        }
        // AppUser user = userOptional.get();
        for (String ingredient : ingredients) {
            UserIngredientCount uic = userIngredientCountRepository
                    .findByUserIdAndIngredient(user.getId(), ingredient);

            if (uic == null) {
                uic = new UserIngredientCount();
                uic.setUser(user);
                uic.setIngredient(ingredient);
                uic.setCount(1);
                userIngredientCountRepository.save(uic);
            } else {
                uic.setCount(uic.getCount() + 1);
            }

        }
        return userLikeRepo.save(like);
    }

    public UserLike addUserLike(UserLike like) {

        return userLikeRepo.save(like);
    }

    public boolean existsByUserIdAndRecipId(Long userId, Long recipeId) {
        return userLikeRepo.existsByUserIdAndRecipId(userId, recipeId);
    }

    @Transactional
    public void deleteByUserIdAndRecipId(Long id, Long recipeId) {
        userLikeRepo.deleteByUserIdAndRecipId(id, recipeId);
    }

    public List<UserLike> findByUser(AppUser user) {
        return userLikeRepo.findByUser(user);
    }

    public List<String> getTop5RecipeCategories(Long userId) {
        List<Object[]> results = userLikeRepo.findTop5RecipeCategoriesByUserId(userId);
        return results.stream()
                .map(result -> (String) result[0]) // extract recipeCategory
                .collect(Collectors.toList());
    }

    public List<UserLike> findAllByUserId(Long userId) {
        return userLikeRepo.findByUser_Id(userId);
    }

}
