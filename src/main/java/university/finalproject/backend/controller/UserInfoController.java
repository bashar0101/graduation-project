package university.finalproject.backend.controller;

import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import university.finalproject.backend.entites.AppUser;
import university.finalproject.backend.entites.UserInfo;
import university.finalproject.backend.repository.UserInfoRepo;
import university.finalproject.backend.repository.UserRepo;
// import university.finalproject.backend.services.UserInfoService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@RestController
@RequestMapping("/v1/backend/controller/usersInfo")
public class UserInfoController {

    @Autowired
    private UserInfoRepo userInfoRepo;
    // @Autowired
    // private UserInfoService userInfoService;
    @Autowired
    private UserRepo userRepo;

    @GetMapping("/{id}")
    public ResponseEntity<Optional<UserInfo>> getUserInfoById(@PathVariable Long id) {
        return ResponseEntity.ok(userInfoRepo.findById(id));
    }

    @PostMapping("")
    public ResponseEntity<String> saveUserInfo(@RequestBody UserInfoRequest request) {
        Optional<AppUser> userOpt = userRepo.findById(request.getUserId());

        if (userOpt.isEmpty()) {
            return ResponseEntity.badRequest().body("User not found");
        }

        UserInfo userInfo = new UserInfo();
        userInfo.setGoal(request.getGoal());
        userInfo.setActivityLevel(request.getActivityLevel());
        userInfo.setWeight(request.getWeight());
        userInfo.setHeight(request.getHeight());
        userInfo.setGender(request.getGender());
        userInfo.setAge(request.getAge());
        userInfo.setUser(userOpt.get());

        userInfoRepo.save(userInfo);

        return ResponseEntity.ok("User info saved");
    }

    @PutMapping("/update")
    public ResponseEntity<String> updateUserInfo(@RequestBody UserInfoRequest request) {
        Optional<AppUser> userOpt = userRepo.findById(request.getUserId());

        if (userOpt.isEmpty()) {
            return ResponseEntity.badRequest().body("User not found");
        }

        AppUser user = userOpt.get();

        // Check if the user already has UserInfo
        Optional<UserInfo> existingUserInfoOpt = userInfoRepo.findByUser(user);

        UserInfo userInfo;

        if (existingUserInfoOpt.isPresent()) {
            // Update existing UserInfo
            userInfo = existingUserInfoOpt.get();
        } else {
            // Create new UserInfo if not exist
            userInfo = new UserInfo();
            userInfo.setUser(user);
        }

        userInfo.setGoal(request.getGoal());
        userInfo.setActivityLevel(request.getActivityLevel());
        userInfo.setWeight(request.getWeight());
        userInfo.setHeight(request.getHeight());
        userInfo.setGender(request.getGender());
        userInfo.setAge(request.getAge());

        userInfoRepo.save(userInfo);

        return ResponseEntity.ok("User info updated");
    }

}
