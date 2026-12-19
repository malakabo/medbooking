package net.malak.appointmentservice.repository;

import net.malak.appointmentservice.entity.BlockedDay;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;

public interface BlockedDayRepository extends JpaRepository<BlockedDay, Long> {
    boolean existsByDoctorIdAndDate(Long doctorId, LocalDate date);
    void deleteByDoctorIdAndDate(Long doctorId, LocalDate date);
}