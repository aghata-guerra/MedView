package com.guerra.medview.service;

import com.guerra.medview.model.Referral;
import com.guerra.medview.model.RiskLevel;
import com.guerra.medview.service.risk.RiskAssessment;
import com.guerra.medview.service.risk.RiskClassifier;
import com.guerra.medview.service.risk.RiskInput;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RiskClassifierTest {

    private final RiskClassifier classifier = new RiskClassifier();

    /** Healthy-looking base: 30 years old, 110/70, fasting glucose 85, no comorbidity. */
    private static RiskInput base(int age, int sys, int dia, int glucose, boolean fasting) {
        return new RiskInput(age, sys, dia, glucose, fasting, false, false, false, false, false);
    }

    @Test
    void healthyPatientIsLowRiskAndStaysInPrimaryCare() {
        RiskAssessment r = classifier.classify(base(30, 110, 70, 85, true));

        assertEquals(RiskLevel.LOW, r.level());
        assertEquals(0, r.score());
        assertEquals(Referral.PRIMARY_CARE_ROUTINE, r.referral());
        assertTrue(r.reasons().isEmpty());
    }

    @Test
    void bloodPressureBands() {
        assertEquals(1, classifier.classify(base(30, 125, 75, 85, true)).score());   // pre-hypertension
        assertEquals(2, classifier.classify(base(30, 140, 85, 85, true)).score());   // stage 1 by systolic
        assertEquals(2, classifier.classify(base(30, 130, 90, 85, true)).score());   // stage 1 by diastolic
        assertEquals(3, classifier.classify(base(30, 160, 85, 85, true)).score());   // stage 2
        assertEquals(4, classifier.classify(base(30, 170, 110, 85, true)).score());  // stage 3 by diastolic
    }

    @Test
    void fastingGlucoseBands() {
        assertEquals(0, classifier.classify(base(30, 110, 70, 99, true)).score());
        assertEquals(1, classifier.classify(base(30, 110, 70, 100, true)).score());
        assertEquals(2, classifier.classify(base(30, 110, 70, 126, true)).score());
        assertEquals(3, classifier.classify(base(30, 110, 70, 200, true)).score());
    }

    @Test
    void randomGlucoseBands() {
        assertEquals(0, classifier.classify(base(30, 110, 70, 139, false)).score());
        assertEquals(1, classifier.classify(base(30, 110, 70, 140, false)).score());
        assertEquals(3, classifier.classify(base(30, 110, 70, 200, false)).score());
    }

    @Test
    void ageIsAnAggravatingFactor() {
        assertEquals(0, classifier.classify(base(44, 110, 70, 85, true)).score());
        assertEquals(1, classifier.classify(base(45, 110, 70, 85, true)).score());
        assertEquals(2, classifier.classify(base(60, 110, 70, 85, true)).score());
    }

    @Test
    void comorbiditiesAddPoints() {
        RiskInput all = new RiskInput(30, 110, 70, 85, true, true, true, true, true, true);

        // cardiovascular 2 + kidney 2 + diabetes 1 + hypertension 1 + obesity 1
        assertEquals(7, classifier.classify(all).score());
    }

    @Test
    void moderateAndHighThresholds() {
        // 140/90 (2) + age 45 (1) = 3 -> MODERATE
        RiskAssessment moderate = classifier.classify(base(45, 140, 90, 85, true));
        assertEquals(RiskLevel.MODERATE, moderate.level());
        assertEquals(Referral.PRIMARY_CARE_PRIORITY, moderate.referral());

        // 150/95 (2) + fasting 180 (2) + age 46 (1) + diabetes (1) + hypertension (1) = 7 -> HIGH
        RiskAssessment high = classifier.classify(
                new RiskInput(46, 150, 95, 180, true, true, true, false, false, false));
        assertEquals(RiskLevel.HIGH, high.level());
        assertEquals(7, high.score());
        assertEquals(Referral.SPECIALIST_VIA_REGULATION, high.referral());
    }

    @Test
    void highScoreBecomesCritical() {
        // 165/102 (3) + fasting 210 (3) + age 65 (2) + cardiovascular (2) = 10 -> CRITICAL
        RiskAssessment r = classifier.classify(
                new RiskInput(65, 165, 102, 210, true, false, false, true, false, false));

        assertEquals(RiskLevel.CRITICAL, r.level());
        assertEquals(Referral.EMERGENCY_CARE, r.referral());
    }

    @Test
    void stageThreeHypertensionIsAtLeastHighEvenWithNothingElse() {
        RiskAssessment r = classifier.classify(base(30, 170, 112, 85, true));

        assertEquals(4, r.score());
        assertEquals(RiskLevel.HIGH, r.level());
    }

    @Test
    void hypertensiveCrisisIsCritical() {
        assertEquals(RiskLevel.CRITICAL, classifier.classify(base(30, 190, 125, 85, true)).level());
        assertEquals(RiskLevel.CRITICAL, classifier.classify(base(30, 150, 120, 85, true)).level());
        assertTrue(classifier.classify(base(30, 190, 100, 85, true)).reasons().stream()
                .anyMatch(text -> text.contains("hypertensive crisis")));
    }

    @Test
    void extremeGlucoseIsCritical() {
        assertEquals(RiskLevel.CRITICAL, classifier.classify(base(30, 110, 70, 320, false)).level());
        assertEquals(RiskLevel.CRITICAL, classifier.classify(base(30, 110, 70, 50, true)).level());
    }

    @Test
    void hypoglycemiaIsAtLeastHigh() {
        assertEquals(RiskLevel.HIGH, classifier.classify(base(30, 110, 70, 65, true)).level());
    }

    @Test
    void reasonsExplainTheScore() {
        RiskAssessment r = classifier.classify(
                new RiskInput(50, 150, 95, 130, true, true, false, false, false, false));

        assertTrue(r.reasons().stream().anyMatch(text -> text.contains("Stage 1")));
        assertTrue(r.reasons().stream().anyMatch(text -> text.contains("diabetes range")));
        assertTrue(r.reasons().stream().anyMatch(text -> text.contains("Age 45")));
        assertTrue(r.reasons().stream().anyMatch(text -> text.contains("Known diabetes")));
    }
}
