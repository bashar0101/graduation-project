package university.finalproject.backend.repository;

import org.springframework.data.repository.CrudRepository;
import org.springframework.stereotype.Repository;

import university.finalproject.backend.entites.UserInfo;

@Repository
public interface UserInfoRepo extends CrudRepository<UserInfo, Long> {

}
