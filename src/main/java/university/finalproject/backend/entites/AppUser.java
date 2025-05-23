package university.finalproject.backend.entites;

import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@Entity
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "user")
public class AppUser {

    @Id
    @GeneratedValue
    private Long id;
    private String firstName;
    private String lastName;
    // private Integer age;
    private String email;
    private String password;

    // @OneToOne(mappedBy = "user", cascade = CascadeType.ALL)
    // private UserInfo userInfo;

    // @OneToMany(mappedBy = "user", cascade = CascadeType.ALL)
    // private List<UserLike> likes;

}
