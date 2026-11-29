package com.guerra.medview.model;

/** Suggested destination for the patient, matching the care network of a city like Gravata-PE. */
public enum Referral {
    /** Routine follow-up at the patient's primary care unit (UBS/ESF). */
    PRIMARY_CARE_ROUTINE,
    /** Priority appointment at the primary care unit, avoiding an unnecessary referral. */
    PRIMARY_CARE_PRIORITY,
    /** Specialist consultation (cardiology/endocrinology) requested through the regulation center. */
    SPECIALIST_VIA_REGULATION,
    /** Immediate evaluation at the emergency care service / general hospital. */
    EMERGENCY_CARE
}
