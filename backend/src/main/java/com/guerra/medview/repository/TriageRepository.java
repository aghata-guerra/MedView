package com.guerra.medview.repository;

import com.guerra.medview.model.Triage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TriageRepository extends JpaRepository<Triage, Long> {

    List<Triage> findByPatientIdOrderByTriagedAtDesc(Long patientId);

    boolean existsByPatientId(Long patientId);
}
