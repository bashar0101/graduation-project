package university.finalproject.backend.entites;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@AllArgsConstructor
@NoArgsConstructor
@Setter
@Getter
@Data
@Builder
public class UserInfo {

    @Id
    @GeneratedValue
    private Long id;

    private String goal;
    private String activityLevel;
    private Double weight;
    private Double height;
    private String gender;
    private Integer age;

    @OneToOne
    @JoinColumn(name = "user_id")
    private AppUser user;
}
