package university.finalproject.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.CrudRepository;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import university.finalproject.backend.entites.AppUser;
import university.finalproject.backend.entites.UserLike;

@Repository
public interface UserLikeRepo extends CrudRepository<UserLike, Long> {
    List<UserLike> findByUser(AppUser user);

    boolean existsByUserIdAndRecipId(Long userId, Long recipId);

    void deleteByUserIdAndRecipId(Long userId, Long recipId);

    List<UserLike> findByUser_Id(Long userId);

    @Query(value = "SELECT recipe_category, COUNT(*) AS count " +
            "FROM user_like " +
            "WHERE user_id = :userId " +
            "GROUP BY recipe_category " +
            "ORDER BY count DESC " +
            "LIMIT 5", nativeQuery = true)
    List<Object[]> findTop5RecipeCategoriesByUserId(@Param("userId") Long userId);
}
