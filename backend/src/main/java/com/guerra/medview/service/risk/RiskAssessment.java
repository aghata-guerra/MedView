package com.guerra.medview.service.risk;

import com.guerra.medview.model.Referral;
import com.guerra.medview.model.RiskLevel;

import java.util.List;

/** Result of the risk engine: level, score, the reasons behind it and the suggested referral. */
public record RiskAssessment(RiskLevel level, int score, List<String> reasons, Referral referral) {
}
