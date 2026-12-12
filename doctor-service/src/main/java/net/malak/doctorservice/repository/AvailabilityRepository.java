package net.malak.doctorservice.repository;

import net.malak.doctorservice.entity.Availability;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.DayOfWeek;
import java.util.List;

public interface AvailabilityRepository extends JpaRepository<Availability, Long> {
    List<Availability> findByDoctorId(Long doctorId);
    List<Availability> findByDayOfWeek(DayOfWeek dayOfWeek);
    void deleteByDoctorId(Long doctorId);
}