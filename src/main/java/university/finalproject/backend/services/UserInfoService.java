package university.finalproject.backend.services;

import org.aspectj.internal.lang.annotation.ajcITD;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import university.finalproject.backend.entites.AppUser;
import university.finalproject.backend.entites.UserInfo;
import university.finalproject.backend.repository.UserInfoRepo;
import university.finalproject.backend.repository.UserRepo;

@Service
public class UserInfoService {

    @Autowired
    private UserInfoRepo userInfoRepo;

    @Autowired
    private UserRepo userRepo;

    public void saveUserInfo(UserInfo userInfo, Long userId) {
        AppUser user = userRepo.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        userInfo.setUser(user); // اربط UserInfo بالمستخدم

        userInfoRepo.save(userInfo);
    }

}
