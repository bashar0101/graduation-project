package university.finalproject.backend.repository;

import org.springframework.data.repository.CrudRepository;
import org.springframework.stereotype.Repository;

import university.finalproject.backend.entites.AppUser;

@Repository
public interface UserRepo extends CrudRepository<AppUser, Long> {
    public AppUser findByEmail(String email);

    boolean existsByEmail(String username);
}
