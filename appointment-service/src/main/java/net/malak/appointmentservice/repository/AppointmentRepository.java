package net.malak.appointmentservice.repository;

import net.malak.appointmentservice.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByDoctorIdAndDateAndStatusIn(Long doctorId, LocalDate date,
                                                       Collection<AppointmentStatus> statuses);
    List<Appointment> findByPatientIdOrderByDateDescStartTimeDesc(Long patientId);
    List<Appointment> findByDoctorIdAndDateOrderByStartTimeAsc(Long doctorId, LocalDate date);
}