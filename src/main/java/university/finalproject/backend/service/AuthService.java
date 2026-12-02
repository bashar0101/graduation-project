package university.finalproject.backend.service;

import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import university.finalproject.backend.dto.AuthDtos.AuthResponse;
import university.finalproject.backend.dto.AuthDtos.LoginRequest;
import university.finalproject.backend.dto.AuthDtos.RegisterRequest;
import university.finalproject.backend.dto.AuthDtos.UserDto;
import university.finalproject.backend.entity.AppUser;
import university.finalproject.backend.exception.ApiException;
import university.finalproject.backend.repository.UserProfileRepository;
import university.finalproject.backend.repository.UserRepository;
import university.finalproject.backend.security.JwtService;

@Service
public class AuthService {
    private final UserRepository users;
    private final UserProfileRepository profiles;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(UserRepository users, UserProfileRepository profiles, PasswordEncoder encoder, JwtService jwt) {
        this.users = users;
        this.profiles = profiles;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "This email is already registered");
        }
        AppUser u = new AppUser();
        u.setFirstName(req.firstName().trim());
        u.setLastName(req.lastName().trim());
        u.setEmail(email);
        u.setPasswordHash(encoder.encode(req.password()));
        users.save(u);
        return new AuthResponse(jwt.issue(u.getId(), email), toDto(u), false);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        // Same message for unknown email and wrong password, so emails can't be probed.
        AppUser u = users.findByEmailIgnoreCase(req.email().trim())
                .filter(x -> encoder.matches(req.password(), x.getPasswordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Wrong email or password"));
        boolean complete = profiles.findByUserId(u.getId()).isPresent();
        return new AuthResponse(jwt.issue(u.getId(), u.getEmail()), toDto(u), complete);
    }

    @Transactional(readOnly = true)
    public AuthResponse me(Long userId) {
        AppUser u = require(userId);
        return new AuthResponse(null, toDto(u), profiles.findByUserId(userId).isPresent());
    }

    public AppUser require(Long userId) {
        return users.findById(userId).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Please sign in"));
    }

    public static UserDto toDto(AppUser u) {
        return new UserDto(u.getId(), u.getFirstName(), u.getLastName(), u.getEmail());
    }
}
