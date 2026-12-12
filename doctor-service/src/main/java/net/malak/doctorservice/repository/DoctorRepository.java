package net.malak.doctorservice.repository;

import net.malak.doctorservice.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    List<Doctor> findByStatus(DoctorStatus status);
    boolean existsByUserId(Long userId);
}