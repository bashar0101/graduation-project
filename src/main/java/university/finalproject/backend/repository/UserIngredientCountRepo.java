package university.finalproject.backend.repository;

import java.util.List;

import org.springframework.data.repository.CrudRepository;

import university.finalproject.backend.entites.UserIngredientCount;

public interface UserIngredientCountRepo extends CrudRepository<UserIngredientCount, Long> {

    public UserIngredientCount findByUserIdAndIngredient(Long id, String ingredents);

    public List<UserIngredientCount> findTop10ByUserIdOrderByCountDesc(Long userId);
}
