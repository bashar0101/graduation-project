package university.finalproject.backend.controller;

import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import university.finalproject.backend.entites.AppUser;
import university.finalproject.backend.services.UserService;

@RestController
@RequestMapping("/v1/backend/controller/users")
// @CrossOrigin(origins = "*")
public class UserController {

    @Autowired
    private UserService userService;

    @PostMapping("/register")
    // @CrossOrigin(origins = "*")
    public ResponseEntity<?> registerUser(@RequestBody AppUser user) {
        if (userService.registerUser(user) != null) {
            return new ResponseEntity<>(user, HttpStatus.CREATED); // ترجع المستخدم المحفوظ ومعه الـ ID
        } else if (userService.registerUser(user) == null) {
            return new ResponseEntity<>("User already registered!", HttpStatus.CONFLICT);
        }
        return new ResponseEntity<>("User registration failed.", HttpStatus.BAD_REQUEST);
    }

    @PostMapping("/login")
    // @CrossOrigin(origins = "*")
    public ResponseEntity<Long> loginUser(@RequestBody LoginRequest loginRequest) {
        Long isAuthenticated = userService.loginUser(loginRequest.getEmail(), loginRequest.getPassword());
        if (isAuthenticated != null) {
            System.out.println("response is " + isAuthenticated);
            return new ResponseEntity<>(isAuthenticated, HttpStatus.OK);
        }
        // return new ResponseEntity<>("Invalid username or password.",
        // HttpStatus.UNAUTHORIZED);
        return new ResponseEntity<>(HttpStatus.UNAUTHORIZED);
    }

    @GetMapping("/{id}")
    // @CrossOrigin(origins = "*")
    public Optional<AppUser> findById(@PathVariable Long id) {
        return userService.findById(id);
    }

    @GetMapping("/email/{email}")
    // @CrossOrigin("*") // Specify the frontend URL
    public AppUser findByEmail(@PathVariable String email) {
        return userService.findByEmail(email);
        // if (user.isPresent()) {
        // return new ResponseEntity<>(user.get(), HttpStatus.OK);
        // }
        // return new ResponseEntity<>(HttpStatus.NOT_FOUND);
    }
}
