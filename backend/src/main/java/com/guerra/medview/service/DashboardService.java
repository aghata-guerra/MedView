package com.guerra.medview.service;

import com.guerra.medview.dto.DashboardSummaryResponse;
import com.guerra.medview.model.RiskLevel;
import com.guerra.medview.repository.TriageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
public class DashboardService {

    private final TriageRepository triageRepository;
    private final Clock clock;

    public DashboardService(TriageRepository triageRepository, Clock clock) {
        this.triageRepository = triageRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse todaySummary() {
        LocalDate today = LocalDate.now(clock);
        LocalDateTime from = today.atStartOfDay();
        LocalDateTime to = today.plusDays(1).atStartOfDay();

        return new DashboardSummaryResponse(
                today,
                triageRepository.countByTriagedAtGreaterThanEqualAndTriagedAtLessThan(from, to),
                count(from, to, RiskLevel.CRITICAL),
                count(from, to, RiskLevel.HIGH),
                count(from, to, RiskLevel.MODERATE),
                count(from, to, RiskLevel.LOW));
    }

    private long count(LocalDateTime from, LocalDateTime to, RiskLevel level) {
        return triageRepository.countByTriagedAtGreaterThanEqualAndTriagedAtLessThanAndRiskLevel(from, to, level);
    }
}
