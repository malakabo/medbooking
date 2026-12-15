package net.malak.authservice.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "users") // "user" est un mot réservé en PostgreSQL
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor @Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password; // toujours haché

    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    // Pour une secrétaire : id du compte du médecin qui l'emploie (sinon null)
    private Long employerId;
}