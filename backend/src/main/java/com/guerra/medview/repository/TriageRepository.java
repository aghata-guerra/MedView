package com.guerra.medview.repository;

import com.guerra.medview.model.RiskLevel;
import com.guerra.medview.model.Triage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface TriageRepository extends JpaRepository<Triage, Long> {

    List<Triage> findByPatientIdOrderByTriagedAtDesc(Long patientId);

    boolean existsByPatientId(Long patientId);

    /** Triages made in [from, to). */
    long countByTriagedAtGreaterThanEqualAndTriagedAtLessThan(LocalDateTime from, LocalDateTime to);

    long countByTriagedAtGreaterThanEqualAndTriagedAtLessThanAndRiskLevel(
            LocalDateTime from, LocalDateTime to, RiskLevel riskLevel);
}
