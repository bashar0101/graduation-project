package university.finalproject.backend.controller;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@AllArgsConstructor
@NoArgsConstructor
@Setter
@Getter
public class UserInfoRequest {
    private String goal;
    private String activityLevel;
    private String gender;
    private Double weight;
    private Double height;
    private Long userId;
    private Integer age;
}
