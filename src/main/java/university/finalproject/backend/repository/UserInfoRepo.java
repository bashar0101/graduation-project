package university.finalproject.backend.repository;

import java.util.Optional;

import org.springframework.data.repository.CrudRepository;
import org.springframework.stereotype.Repository;

import university.finalproject.backend.entites.AppUser;
import university.finalproject.backend.entites.UserInfo;

@Repository
public interface UserInfoRepo extends CrudRepository<UserInfo, Long> {

    Optional<UserInfo> findByUser(AppUser user);

}
