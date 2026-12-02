package university.finalproject.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import university.finalproject.backend.entity.UserLike;

public interface UserLikeRepository extends JpaRepository<UserLike, Long> {
    List<UserLike> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<UserLike> findByUserIdAndRecipeId(Long userId, Long recipeId);

    @Query("select l.recipeId from UserLike l where l.user.id = :userId order by l.createdAt desc")
    List<Long> findRecipeIds(@Param("userId") Long userId);

    @Query("select l.category, count(l) from UserLike l where l.user.id = :userId and l.category is not null "
            + "group by l.category order by count(l) desc")
    List<Object[]> countByCategory(@Param("userId") Long userId);
}
