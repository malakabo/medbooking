package net.malak.doctorservice.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "doctors")
@Getter @Setter @NoArgsConstructor
public class Doctor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long userId; // identifiant du compte dans auth-service

    private String fullName;
    private String specialty;
    private String address;
    private String city;
    private String phone;
    private Double latitude;
    private Double longitude;

    @Enumerated(EnumType.STRING)
    private DoctorStatus status = DoctorStatus.EN_ATTENTE;
}