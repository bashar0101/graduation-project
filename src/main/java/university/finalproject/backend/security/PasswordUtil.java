package university.finalproject.backend.security;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

public class PasswordUtil {
    private static final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    // Method to encrypt password
    public static String encryptPassword(String rawPassword) {
        return passwordEncoder.encode(rawPassword);
    }
}
