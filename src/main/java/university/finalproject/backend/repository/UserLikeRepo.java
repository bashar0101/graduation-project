package university.finalproject.backend.repository;

import java.util.List;

import org.springframework.data.repository.CrudRepository;
import org.springframework.stereotype.Repository;

import university.finalproject.backend.entites.AppUser;
import university.finalproject.backend.entites.UserLike;

@Repository
public interface UserLikeRepo extends CrudRepository<UserLike, Long> {
    List<UserLike> findByUser(AppUser user);

    boolean existsByUserIdAndRecipId(Long userId, Long recipId);

    void deleteByUserIdAndRecipId(Long userId, Long recipId);
}
