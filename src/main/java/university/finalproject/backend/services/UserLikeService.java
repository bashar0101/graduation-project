package university.finalproject.backend.services;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import jakarta.transaction.Transactional;
import university.finalproject.backend.entites.AppUser;
import university.finalproject.backend.entites.UserLike;
import university.finalproject.backend.repository.UserLikeRepo;

@Service
public class UserLikeService {

    @Autowired
    private UserLikeRepo userLikeRepo;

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

}
