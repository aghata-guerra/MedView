package com.guerra.medview.service.risk;

import com.guerra.medview.model.Referral;
import com.guerra.medview.model.RiskLevel;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Risk engine: turns the triage data into a risk level and a suggested referral.
 * It is pure logic (no database), so every rule can be unit tested.
 *
 * <p>Points are added for blood pressure, glucose, age and comorbidities; the total gives the level
 * (0-2 LOW, 3-5 MODERATE, 6-8 HIGH, 9+ CRITICAL). Some findings force a minimum level.
 *
 * <p>Cut-offs (academic project, not for real clinical use):
 * <ul>
 *   <li>Blood pressure: Diretrizes Brasileiras de Hipertensao Arterial 2020 (SBC) - pre-hypertension
 *       120-139/80-89, stage 1 140-159/90-99, stage 2 160-179/100-109, stage 3 &gt;=180/&gt;=110,
 *       hypertensive crisis systolic &gt;=180 and/or diastolic &gt;=120.</li>
 *   <li>Glucose: Sociedade Brasileira de Diabetes - fasting 100-125 pre-diabetes, &gt;=126 diabetes range;
 *       random glucose &gt;=200 in the diabetes range. Random 140-199 and the extreme values (&lt;54,
 *       &gt;=300) are project criteria.</li>
 *   <li>Age: 45+ (SBD screening age) and 60+ (elderly) as aggravating factors.</li>
 * </ul>
 */
@Component
public class RiskClassifier {

    public RiskAssessment classify(RiskInput in) {
        List<String> reasons = new ArrayList<>();
        int score = 0;
        RiskLevel minimum = RiskLevel.LOW;

        // ---- Blood pressure (the worse of systolic/diastolic decides the stage)
        int sys = in.systolicPressure();
        int dia = in.diastolicPressure();
        if (sys >= 180 || dia >= 110) {
            score += 4;
            reasons.add("Stage 3 hypertension range (" + sys + "/" + dia + " mmHg)");
            minimum = max(minimum, RiskLevel.HIGH);
            if (sys >= 180 || dia >= 120) {
                reasons.add("Possible hypertensive crisis (systolic >=180 and/or diastolic >=120 mmHg)");
                minimum = max(minimum, RiskLevel.CRITICAL);
            }
        } else if (sys >= 160 || dia >= 100) {
            score += 3;
            reasons.add("Stage 2 hypertension range (" + sys + "/" + dia + " mmHg)");
        } else if (sys >= 140 || dia >= 90) {
            score += 2;
            reasons.add("Stage 1 hypertension range (" + sys + "/" + dia + " mmHg)");
        } else if (sys >= 120 || dia >= 80) {
            score += 1;
            reasons.add("Pre-hypertension range (" + sys + "/" + dia + " mmHg)");
        }

        // ---- Glucose
        int glucose = in.glucoseMgDl();
        String kind = in.fasting() ? "fasting" : "random";
        if (glucose < 54) {
            score += 3;
            reasons.add("Severe hypoglycemia (" + glucose + " mg/dL)");
            minimum = max(minimum, RiskLevel.CRITICAL);
        } else if (glucose < 70) {
            score += 3;
            reasons.add("Hypoglycemia (" + glucose + " mg/dL)");
            minimum = max(minimum, RiskLevel.HIGH);
        } else if (glucose >= 300) {
            score += 3;
            reasons.add("Severe hyperglycemia (" + glucose + " mg/dL, " + kind + ")");
            minimum = max(minimum, RiskLevel.CRITICAL);
        } else if (in.fasting()) {
            if (glucose >= 200) {
                score += 3;
                reasons.add("Very high fasting glucose (" + glucose + " mg/dL)");
            } else if (glucose >= 126) {
                score += 2;
                reasons.add("Fasting glucose in the diabetes range (" + glucose + " mg/dL)");
            } else if (glucose >= 100) {
                score += 1;
                reasons.add("Fasting glucose in the pre-diabetes range (" + glucose + " mg/dL)");
            }
        } else {
            if (glucose >= 200) {
                score += 3;
                reasons.add("Random glucose in the diabetes range (" + glucose + " mg/dL)");
            } else if (glucose >= 140) {
                score += 1;
                reasons.add("Elevated random glucose (" + glucose + " mg/dL)");
            }
        }

        // ---- Age (aggravating factor)
        if (in.age() >= 60) {
            score += 2;
            reasons.add("Age 60 or older (" + in.age() + ")");
        } else if (in.age() >= 45) {
            score += 1;
            reasons.add("Age 45 or older (" + in.age() + ")");
        }

        // ---- Comorbidities
        if (in.cardiovascularDisease()) {
            score += 2;
            reasons.add("Cardiovascular disease");
        }
        if (in.kidneyDisease()) {
            score += 2;
            reasons.add("Kidney disease");
        }
        if (in.diabetes()) {
            score += 1;
            reasons.add("Known diabetes");
        }
        if (in.hypertension()) {
            score += 1;
            reasons.add("Known hypertension");
        }
        if (in.obesity()) {
            score += 1;
            reasons.add("Obesity");
        }

        RiskLevel level = max(levelFor(score), minimum);
        return new RiskAssessment(level, score, List.copyOf(reasons), referralFor(level));
    }

    private static RiskLevel levelFor(int score) {
        if (score >= 9) {
            return RiskLevel.CRITICAL;
        }
        if (score >= 6) {
            return RiskLevel.HIGH;
        }
        if (score >= 3) {
            return RiskLevel.MODERATE;
        }
        return RiskLevel.LOW;
    }

    private static Referral referralFor(RiskLevel level) {
        return switch (level) {
            case LOW -> Referral.PRIMARY_CARE_ROUTINE;
            case MODERATE -> Referral.PRIMARY_CARE_PRIORITY;
            case HIGH -> Referral.SPECIALIST_VIA_REGULATION;
            case CRITICAL -> Referral.EMERGENCY_CARE;
        };
    }

    private static RiskLevel max(RiskLevel a, RiskLevel b) {
        return a.ordinal() >= b.ordinal() ? a : b;
    }
}
