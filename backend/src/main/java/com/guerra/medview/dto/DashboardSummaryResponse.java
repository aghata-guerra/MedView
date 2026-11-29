package com.guerra.medview.dto;

import java.time.LocalDate;

/** Numbers for the home dashboard: triages performed today, split by risk level. */
public record DashboardSummaryResponse(
        LocalDate date,
        long triagedToday,
        long critical,
        long high,
        long moderate,
        long low
) {
}
