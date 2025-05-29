package university.finalproject.backend.services;

import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import university.finalproject.backend.entites.AppUser;
import university.finalproject.backend.repository.UserRepo;

@Service
public class UserService {

    @Autowired
    private UserRepo userRepo;
    private PasswordEncoder passwordEncoder;

    

    // Validate password on login
    public boolean validatePassword(String rawPassword, String storedHashedPassword) {
        return passwordEncoder.matches(rawPassword, storedHashedPassword);
    }

    public void encodePassword(AppUser user) {
        passwordEncoder = new BCryptPasswordEncoder();
        user.setPassword(passwordEncoder.encode(user.getPassword()));
    }

    public AppUser registerUser(AppUser user) {
        if (userRepo.existsByEmail(user.getEmail())) {
            return null;
        } else {
            encodePassword(user);
            userRepo.save(user);
        }
        return userRepo.save(user);
    }

    // Method to login and validate user credentials
    public Long loginUser(String email, String rawPassword) {
        // Retrieve the user by username
        AppUser user = userRepo.findByEmail(email);
        // Check if the user exists and the password matches
        if (user != null && validatePassword(rawPassword, user.getPassword())) {
            return user.getId();
        } else {
            return null;
        }
    }

    // --------------------------------
    public void updateUser(AppUser user) {
        userRepo.save(user);
    }

    public Optional<AppUser> findById(Long id) {
        return userRepo.findById(id);
    }

    public AppUser findByEmail(String email) {
        return userRepo.findByEmail(email);
    }

}
